
import React, { useState, useRef } from 'react';
import { VariantProfile } from '../types';
import { Plus, Trash2, UploadCloud, Layers, Zap, Loader2, Image as ImageIcon, X, Check, FileImage, ChevronUp, Sparkles, Wand2 } from 'lucide-react';
import { extractVisualFeatures } from '../services/geminiService';

interface VariantManagerProps {
  variants: VariantProfile[];
  onAddVariants: (variants: { name: string, description: string, image?: string }[]) => void;
  onRemoveVariant: (id: string) => void;
  onBatchGenerate: (variant: VariantProfile) => void;
  isProcessing: boolean;
  isCollapsed?: boolean;
  onToggle?: () => void;
}

interface PendingVariant {
    id: string; // Local temp ID
    name: string;
    description: string;
    image: string | null;
    isAnalyzing: boolean;
}

export const VariantManager: React.FC<VariantManagerProps> = ({ variants, onAddVariants, onRemoveVariant, onBatchGenerate, isProcessing, isCollapsed, onToggle }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [pendingVariants, setPendingVariants] = useState<PendingVariant[]>([
      { id: '1', name: '', description: '', image: null, isAnalyzing: false }
  ]);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeUploadId = useRef<string | null>(null);

  const handleImageUploadTrigger = (id: string) => {
      activeUploadId.current = id;
      fileInputRef.current?.click();
  };

  const processFile = async (file: File, id: string) => {
      if (!file.type.startsWith('image/')) return;
      
      const reader = new FileReader();
      reader.onloadend = async () => {
          const base64 = reader.result as string;
          
          // Set image immediately
          setPendingVariants(prev => prev.map(v => 
              v.id === id ? { ...v, image: base64, isAnalyzing: true } : v
          ));

          // Start AI Analysis
          try {
              const features = await extractVisualFeatures(base64);
              setPendingVariants(prev => prev.map(v => 
                  v.id === id ? { ...v, name: features.name, description: features.description, isAnalyzing: false } : v
              ));
          } catch (e) {
              setPendingVariants(prev => prev.map(v => 
                  v.id === id ? { ...v, isAnalyzing: false } : v
              ));
          }
          
          if (activeUploadId.current === id && fileInputRef.current) {
              fileInputRef.current.value = '';
          }
      };
      reader.readAsDataURL(file);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && activeUploadId.current) {
        processFile(file, activeUploadId.current);
    }
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
      e.preventDefault();
      setDraggingId(id);
  };

  const handleDragLeave = (e: React.DragEvent) => {
      e.preventDefault();
      setDraggingId(null);
  };

  const handleDrop = (e: React.DragEvent, id: string) => {
      e.preventDefault();
      setDraggingId(null);
      const file = e.dataTransfer.files?.[0];
      if (file) processFile(file, id);
  };

  const handlePaste = (e: React.ClipboardEvent, id: string) => {
      const items = e.clipboardData.items;
      for (let i = 0; i < items.length; i++) {
          if (items[i].type.indexOf('image') !== -1) {
              const file = items[i].getAsFile();
              if (file) {
                  e.preventDefault();
                  processFile(file, id);
                  break;
              }
          }
      }
  };

  const updateRow = (id: string, field: keyof PendingVariant, value: string) => {
      setPendingVariants(prev => prev.map(v => v.id === id ? { ...v, [field]: value } : v));
  };

  const addRow = () => {
      setPendingVariants(prev => [...prev, { id: Date.now().toString(), name: '', description: '', image: null, isAnalyzing: false }]);
  };

  const removeRow = (id: string) => {
      if (pendingVariants.length > 1) {
          setPendingVariants(prev => prev.filter(v => v.id !== id));
      } else {
          setPendingVariants([{ id: Date.now().toString(), name: '', description: '', image: null, isAnalyzing: false }]);
      }
  };

  const handleSubmit = () => {
    const validVariants = pendingVariants
        .filter(v => v.name.trim() && v.description.trim())
        .map(v => ({
            name: v.name,
            description: v.description,
            image: v.image || undefined
        }));

    if (validVariants.length > 0) {
      onAddVariants(validVariants);
      setIsAdding(false);
      setPendingVariants([{ id: Date.now().toString(), name: '', description: '', image: null, isAnalyzing: false }]);
    }
  };

  return (
    <div className="glass-panel rounded-3xl p-6 lg:p-8 shadow-2xl relative overflow-hidden transition-all duration-500 hover:border-white/10">
      <div 
        className={`flex items-center justify-between border-b border-white/5 pb-4 mb-5 select-none ${onToggle ? 'cursor-pointer' : ''}`}
        onClick={onToggle}
      >
        <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shadow-lg transition-all duration-300 bg-indigo-500 text-white ${isCollapsed ? 'opacity-80 scale-90' : 'scale-100'}`}>05</div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Layers size={16} className="opacity-80" />
                视觉变体管理 (Visual Variant Center)
            </h2>
        </div>
        <div className="flex items-center gap-3">
            {onToggle && (
                 <div className={`p-1.5 rounded-full bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white transition-all duration-300 ${isCollapsed ? 'rotate-180' : 'rotate-0'}`}>
                    <ChevronUp size={16} />
                 </div>
             )}
        </div>
      </div>

      <div className={`transition-all duration-500 ease-in-out overflow-hidden ${isCollapsed ? 'max-h-0 opacity-0' : 'max-h-[2000px] opacity-100'}`}>
        <div className="space-y-4">
            <div className="flex items-center justify-between mb-4 px-1 pb-4 border-b border-white/5">
                <div className="flex flex-col">
                    <span className="text-xs font-bold text-white tracking-wide flex items-center gap-2">
                        变体矩阵管理 <Sparkles size={12} className="text-indigo-400 animate-pulse" />
                    </span>
                    <span className="text-[10px] text-slate-500">仅需上传变体图片，AI 将自动解构 CMF 属性并同步方案</span>
                </div>
                <button 
                    onClick={() => setIsAdding(!isAdding)}
                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest border transition-all active:scale-95 ${isAdding ? 'bg-slate-800 text-white border-white/20' : 'bg-indigo-600 text-white border-indigo-500 shadow-xl shadow-indigo-500/20 hover:bg-indigo-500 hover:-translate-y-0.5'}`}
                >
                    {isAdding ? '取消操作' : '快速识别变体'}
                    <Plus size={16} className={isAdding ? 'rotate-45 transition-transform' : 'transition-transform'} />
                </button>
            </div>

            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload}/>

            {isAdding && (
                <div className="bg-indigo-950/10 rounded-2xl p-5 border border-indigo-500/20 animate-in slide-in-from-top-2 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500"></div>
                    
                    <div className="space-y-4 mb-4 max-h-[500px] overflow-y-auto custom-scrollbar pr-2">
                        {pendingVariants.map((row, index) => (
                            <div 
                                key={row.id} 
                                className={`
                                    grid grid-cols-12 gap-5 items-center bg-slate-900/40 p-4 rounded-2xl border transition-all animate-in fade-in slide-in-from-left-2 relative group
                                    ${row.isAnalyzing ? 'border-indigo-500/50 bg-indigo-500/5' : 'border-white/5 hover:border-white/10'}
                                `}
                            >
                                <div className="col-span-3">
                                    <div 
                                        onClick={() => handleImageUploadTrigger(row.id)}
                                        onDragOver={(e) => handleDragOver(e, row.id)}
                                        onDragLeave={handleDragLeave}
                                        onDrop={(e) => handleDrop(e, row.id)}
                                        className={`
                                            h-24 w-full rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer relative overflow-hidden transition-all duration-500
                                            ${draggingId === row.id 
                                                ? 'border-indigo-500 bg-indigo-500/20 scale-105 shadow-2xl' 
                                                : row.image 
                                                    ? 'border-transparent shadow-lg' 
                                                    : 'border-white/10 hover:border-indigo-500/40 hover:bg-indigo-500/5'
                                            }
                                        `}
                                    >
                                        {row.image ? (
                                            <>
                                                <img src={row.image} className={`absolute inset-0 w-full h-full object-cover transition-opacity ${row.isAnalyzing ? 'opacity-40 blur-[2px]' : 'opacity-100'}`} />
                                                <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 flex items-center justify-center transition-opacity backdrop-blur-sm">
                                                    <Wand2 size={24} className="text-white" />
                                                </div>
                                                {row.isAnalyzing && (
                                                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                                                        <Loader2 size={24} className="text-indigo-400 animate-spin" />
                                                        <span className="text-[8px] font-black text-white uppercase tracking-widest">AI_ANALYZING...</span>
                                                    </div>
                                                )}
                                            </>
                                        ) : (
                                            <div className="text-center p-2 pointer-events-none space-y-2">
                                                <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center mx-auto group-hover:bg-indigo-500/20 group-hover:text-indigo-400 transition-all">
                                                    <UploadCloud size={20} />
                                                </div>
                                                <span className={`text-[9px] font-black uppercase tracking-widest block transition-colors ${draggingId === row.id ? 'text-indigo-300' : 'text-slate-500 group-hover:text-slate-300'}`}>
                                                    {draggingId === row.id ? 'Drop Image' : '识别图片属性'}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                
                                <div className="col-span-8 flex flex-col gap-3">
                                    <div className="space-y-3">
                                        <div className="relative">
                                            <input 
                                                type="text" 
                                                value={row.name} 
                                                onChange={e => updateRow(row.id, 'name', e.target.value)}
                                                onPaste={(e) => handlePaste(e, row.id)}
                                                placeholder={row.isAnalyzing ? "正在生成名称..." : "变体名称 (如: Arctic Blue)"} 
                                                className={`w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-xs text-white outline-none focus:border-indigo-500/50 transition-all placeholder-slate-700 font-bold ${row.isAnalyzing ? 'animate-pulse' : ''}`} 
                                            />
                                        </div>
                                        <div className="relative">
                                            <textarea 
                                                value={row.description} 
                                                onChange={e => updateRow(row.id, 'description', e.target.value)}
                                                onPaste={(e) => handlePaste(e, row.id)}
                                                placeholder={row.isAnalyzing ? "正在识别材质特征..." : "AI 提取的材质/工艺描述..."} 
                                                className={`w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-[11px] text-slate-400 outline-none focus:border-indigo-500/50 transition-all placeholder-slate-700 h-16 resize-none leading-relaxed ${row.isAnalyzing ? 'animate-pulse' : ''}`} 
                                            />
                                        </div>
                                    </div>
                                    {row.name && !row.isAnalyzing && (
                                        <div className="flex items-center gap-2">
                                            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[8px] font-black uppercase tracking-widest border border-emerald-500/20 flex items-center gap-1">
                                                <Check size={8}/> AI_IDENTIFIED_CMF
                                            </span>
                                        </div>
                                    )}
                                </div>

                                <div className="col-span-1 flex items-center justify-center">
                                    <button 
                                        onClick={() => removeRow(row.id)}
                                        className="p-3 text-slate-600 hover:text-rose-500 hover:bg-rose-500/10 rounded-xl transition-all active:scale-90"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                    
                    <div className="flex items-center justify-between pt-5 border-t border-white/5">
                        <button 
                            onClick={addRow} 
                            className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-2 transition-all active:scale-95 border border-white/5"
                        >
                            <Plus size={16} /> 增加行 (Add Row)
                        </button>
                        
                        <div className="flex gap-3">
                            <button 
                                onClick={() => setIsAdding(false)}
                                className="px-6 py-2.5 text-slate-500 hover:text-white text-[10px] font-black uppercase tracking-widest"
                            >
                                取消
                            </button>
                            <button 
                                onClick={handleSubmit} 
                                disabled={!pendingVariants.some(v => v.name.trim() && v.description.trim())} 
                                className="px-10 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white rounded-xl text-xs font-black uppercase tracking-widest disabled:opacity-30 shadow-2xl shadow-indigo-900/40 active:scale-95 transition-all flex items-center gap-2 border border-indigo-400/30"
                            >
                                <Check size={16} /> 
                                确认添加变体组 ({pendingVariants.filter(v => v.name.trim() && v.description.trim()).length})
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {variants.length === 0 && !isAdding ? (
                <div className="text-center py-12 border-2 border-dashed border-white/5 rounded-[32px] bg-slate-950/20 group/empty hover:bg-indigo-500/5 hover:border-indigo-500/20 transition-all duration-500">
                    <div className="w-20 h-20 rounded-3xl bg-white/5 flex items-center justify-center mx-auto mb-5 text-slate-700 group-hover/empty:scale-110 group-hover/empty:text-indigo-400 transition-all duration-500">
                        <Layers size={40} strokeWidth={1.5} />
                    </div>
                    <div className="space-y-1">
                        <h4 className="text-sm font-bold text-slate-400 group-hover/empty:text-white transition-colors">开启变体裂变流</h4>
                        <p className="text-[11px] text-slate-600 max-w-[240px] mx-auto leading-relaxed">拖入新颜色或材质的变体图，AI 将基于当前架构自动生成全套 Listing 方案。</p>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[500px] overflow-y-auto custom-scrollbar p-1">
                    {variants.map(v => (
                        <div key={v.id} className="group relative bg-slate-900/40 border border-white/5 rounded-2xl overflow-hidden hover:border-indigo-500/40 transition-all duration-500 ease-spring hover:-translate-y-1 hover:shadow-2xl">
                            <div className="flex gap-4 p-4">
                                <div className="w-16 h-16 rounded-xl bg-black/40 overflow-hidden shrink-0 border border-white/5 group-hover:border-indigo-500/30 transition-all">
                                    {v.referenceImage ? (
                                        <img src={v.referenceImage} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-slate-600"><ImageIcon size={20}/></div>
                                    )}
                                </div>
                                <div className="flex-1 min-w-0 py-1">
                                    <h4 className="text-[13px] font-bold text-white truncate mb-1 group-hover:text-indigo-300 transition-colors">{v.name}</h4>
                                    <p className="text-[10px] text-slate-500 line-clamp-2 leading-relaxed opacity-80">{v.description}</p>
                                </div>
                            </div>
                            
                            <div className="px-4 py-3 bg-white/[0.02] border-t border-white/5 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0">
                                <button 
                                    onClick={() => onBatchGenerate(v)}
                                    disabled={isProcessing}
                                    className="flex-1 flex items-center justify-center gap-2 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 shadow-lg shadow-indigo-950/50"
                                >
                                    {isProcessing ? <Loader2 size={12} className="animate-spin"/> : <Zap size={12} className="fill-white" />}
                                    一键生成全案
                                </button>
                                <button 
                                    onClick={() => onRemoveVariant(v.id)} 
                                    className="ml-2 p-1.5 text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
      </div>
    </div>
  );
};
