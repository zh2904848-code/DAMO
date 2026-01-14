
import React, { useState, useRef } from 'react';
import { LibraryAsset, LayoutTemplate } from '../types';
import { Image as ImageIcon, Plus, Trash2, Search, X, FolderOpen, UploadCloud, Layout as LayoutIcon, Eye, Download, Grid, Layers, Copy, Check } from 'lucide-react';
import { COMMON_LAYOUTS, LayoutPreview } from './LayoutPreview';

interface AssetLibraryProps {
  assets: LibraryAsset[];
  onAddAsset: (file: File) => void;
  onDeleteAsset: (id: string) => void;
  onSelectAsset?: (asset: LibraryAsset) => void; // Optional: If provided, acts as a picker
  className?: string;
}

// Order of categories for display
const CATEGORY_ORDER = ['主图', '场景图', '多变体', '对比图', '细节图', '尺寸图', '步骤图', '爆炸图', '通用信息图'];

export const AssetLibrary: React.FC<AssetLibraryProps> = ({ assets, onAddAsset, onDeleteAsset, onSelectAsset, className = "" }) => {
  const [activeTab, setActiveTab] = useState<'uploads' | 'templates'>('uploads');
  const [isDragging, setIsDragging] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [previewAsset, setPreviewAsset] = useState<LibraryAsset | null>(null);
  const [copiedAssetId, setCopiedAssetId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredAssets = assets.filter(a => a.name.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredLayouts = COMMON_LAYOUTS.filter(l => 
      l.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      l.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      Array.from(e.dataTransfer.files).forEach((file: File) => {
          if (file.type.startsWith('image/')) onAddAsset(file);
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      Array.from(e.target.files).forEach(file => onAddAsset(file));
    }
  };

  const copyToClipboard = (e: React.MouseEvent, text: string, id: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedAssetId(id);
    setTimeout(() => setCopiedAssetId(null), 2000);
  };

  const copyAssetToClipboard = async (e: React.MouseEvent, asset: LibraryAsset) => {
    e.stopPropagation();
    try {
      // Prefer copying the image binary via Clipboard API
      if ('clipboard' in navigator && typeof (window as any).ClipboardItem !== 'undefined') {
        const res = await fetch(asset.url, { cache: 'no-store' });
        const blob = await res.blob();
        const ClipboardItemCtor = (window as any).ClipboardItem;
        const item = new ClipboardItemCtor({ [blob.type]: blob });
        await navigator.clipboard.write([item]);
      } else {
        // Fallback: copy URL
        await navigator.clipboard.writeText(asset.url);
      }
      setCopiedAssetId(asset.id);
      setTimeout(() => setCopiedAssetId(null), 2000);
    } catch {
      // Final fallback to URL on any error
      try {
        await navigator.clipboard.writeText(asset.url);
        setCopiedAssetId(asset.id);
        setTimeout(() => setCopiedAssetId(null), 2000);
      } catch {
        // noop
      }
    }
  };

  // Helper to handle main click on card
  const handleCardClick = (asset: LibraryAsset) => {
      if (onSelectAsset) {
          onSelectAsset(asset);
      } else {
          setPreviewAsset(asset);
      }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    let handled = false;

    if (items && items.length > 0) {
      Array.from(items).forEach((item) => {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            onAddAsset(file);
            handled = true;
          }
        }
      });
    }

    if (!handled && e.clipboardData?.files?.length > 0) {
      Array.from(e.clipboardData.files).forEach((file) => {
        if (file.type.startsWith('image/')) {
          e.preventDefault();
          onAddAsset(file);
          handled = true;
        }
      });
    }
  };

  return (
    <div 
        className={`flex flex-col h-full bg-slate-900 border border-white/10 rounded-2xl overflow-hidden shadow-2xl outline-none ${className}`}
        onPaste={handlePaste}
        tabIndex={0}
    >
      {/* Header */}
      <div className="p-4 border-b border-white/10 bg-slate-950/50 flex flex-col gap-4 shrink-0">
        <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-500/20 rounded-lg text-indigo-400">
                    <FolderOpen size={18} />
                </div>
                <div>
                    <h3 className="text-sm font-bold text-white">资源中心 (Resource Center)</h3>
                    <p className="text-[10px] text-slate-500">Manage visuals & templates</p>
                </div>
            </div>
            
            <div className="flex bg-slate-900/50 p-1 rounded-lg border border-white/5">
                <button 
                    onClick={() => setActiveTab('uploads')}
                    className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${activeTab === 'uploads' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:text-white'}`}
                >
                    我的素材 ({assets.length})
                </button>
                <button 
                    onClick={() => setActiveTab('templates')}
                    className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${activeTab === 'templates' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:text-white'}`}
                >
                    内置模板 ({COMMON_LAYOUTS.length})
                </button>
            </div>
        </div>

        <div className="relative w-full">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input 
                type="text" 
                placeholder={activeTab === 'uploads' ? "搜索图片名称..." : "搜索模板名称/类型..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-black/20 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white outline-none focus:border-indigo-500/50 transition-all"
            />
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-black/20">
        
        {activeTab === 'uploads' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {/* Upload Button */}
                <div 
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`aspect-[4/5] rounded-xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all duration-300 ease-spring hover:-translate-y-1 hover:shadow-lg group
                        ${isDragging ? 'border-indigo-500 bg-indigo-500/10' : 'border-white/10 hover:border-indigo-500/50 hover:bg-white/5'}
                    `}
                >
                    <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mb-3 group-hover:bg-indigo-500/20 group-hover:text-indigo-400 transition-colors text-slate-500">
                        <UploadCloud size={24} />
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase text-center px-2 group-hover:text-indigo-300 transition-colors">
                        {isDragging ? 'Release to Add' : 'Click / Drag Image'}
                    </span>
                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*" multiple onChange={handleFileChange} />
                </div>

                {/* Assets Grid - NEW DESIGN: Separate Footer for reliable clicking */}
                {filteredAssets.map(asset => (
                    <div 
                        key={asset.id} 
                        className="flex flex-col bg-slate-900 border border-white/10 rounded-xl overflow-hidden shadow-sm hover:shadow-lg hover:border-indigo-500/30 transition-all group duration-300 ease-spring hover:-translate-y-1"
                    >
                        {/* Image Area - Clicks trigger main action (Select/Preview) */}
                        <div 
                            className="relative aspect-square bg-black/20 cursor-pointer overflow-hidden"
                            onClick={() => handleCardClick(asset)}
                        >
                            <img src={asset.url} alt={asset.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                            {/* Zoom Hint Overlay */}
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100 gap-3">
                              {onSelectAsset ? (
                                  <span className="bg-indigo-600/90 text-white text-[10px] font-bold px-3 py-1.5 rounded-full shadow-lg backdrop-blur-sm">选择 (Select)</span>
                              ) : (
                                  <>
                                      <div className="bg-black/50 p-2 rounded-full backdrop-blur-sm text-white hover:bg-indigo-600 transition-colors shadow-lg" title="Preview"><Eye size={16} /></div>
                                      <div 
                                          className="bg-black/50 p-2 rounded-full backdrop-blur-sm text-white hover:bg-emerald-600 transition-colors shadow-lg" 
                                          title="复制素材"
                                          onClick={(e) => copyAssetToClipboard(e, asset)}
                                      >
                                          {copiedAssetId === asset.id ? <Check size={16} /> : <Copy size={16} />}
                                      </div>
                                  </>
                              )}
                            </div>
                        </div>

                        {/* Persistent Footer Area - Actions always available */}
                        <div className="p-2.5 bg-slate-950 border-t border-white/5 flex items-center justify-between gap-2 shrink-0">
                            <div className="min-w-0 flex-1">
                                <div className="truncate text-[10px] font-medium text-slate-300 group-hover:text-white transition-colors" title={asset.name}>
                                    {asset.name}
                                </div>
                                <div className="text-[9px] text-slate-600 truncate">
                                    {new Date(asset.createdAt).toLocaleDateString()}
                                </div>
                            </div>
                            
                            <div className="flex items-center gap-1 shrink-0">
                                <button 
                                    onClick={(e) => { e.stopPropagation(); onDeleteAsset(asset.id); }}
                                    className="p-1.5 text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 rounded transition-colors"
                                    title="Delete"
                                >
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        ) : (
            <div className="space-y-8 pb-10">
                {CATEGORY_ORDER.map((category) => {
                    const categoryLayouts = filteredLayouts.filter(l => l.category === category);
                    if (categoryLayouts.length === 0) return null;

                    return (
                        <div key={category} className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                            <div className="flex items-center gap-3 mb-4 sticky top-0 bg-slate-900/95 backdrop-blur-md py-3 z-10 -mx-2 px-2 border-b border-white/5">
                                <span className="w-1.5 h-4 rounded-full bg-indigo-500"></span>
                                <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                                    {category}
                                    <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] text-slate-400 font-mono">{categoryLayouts.length}</span>
                                </h4>
                            </div>
                            
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
                                {categoryLayouts.map((layout) => (
                                    <div key={layout.id} className="bg-slate-950 border border-white/5 rounded-xl overflow-hidden group hover:border-indigo-500/30 transition-all shadow-sm hover:shadow-md">
                                        <div className="aspect-square p-3 bg-black/20">
                                            <LayoutPreview layout={layout} className="w-full h-full rounded-lg shadow-inner border border-white/5" />
                                        </div>
                                        <div className="p-3 border-t border-white/5 bg-white/[0.02]">
                                            <div className="flex items-center justify-between mb-1">
                                                <div className="text-[10px] font-bold text-slate-200 truncate pr-2">{layout.name}</div>
                                                <div className="text-[8px] px-1 rounded bg-slate-800 text-slate-500 font-mono uppercase shrink-0">{layout.type}</div>
                                            </div>
                                            <p className="text-[9px] text-slate-500 line-clamp-2 leading-relaxed">{layout.description}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}
                
                {filteredLayouts.length === 0 && (
                    <div className="text-center text-slate-500 text-xs py-10">未找到匹配的模板</div>
                )}
            </div>
        )}

        {/* Empty States */}
        {activeTab === 'uploads' && filteredAssets.length === 0 && assets.length > 0 && (
            <div className="text-center text-slate-500 text-xs mt-10">未找到匹配的素材</div>
        )}
      </div>
      
      {/* Footer Info */}
      <div className="p-3 bg-slate-950/50 border-t border-white/10 text-[10px] text-slate-500 flex justify-between shrink-0">
          <span>Supported: JPG, PNG, WEBP</span>
          <span>{activeTab === 'uploads' ? 'Local Storage' : 'System Templates'}</span>
      </div>

      {/* PREVIEW MODAL */}
      {previewAsset && (
          <div 
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-md animate-in fade-in"
            onClick={() => setPreviewAsset(null)}
          >
              <div className="relative max-w-[95vw] max-h-[95vh] flex flex-col items-center" onClick={e => e.stopPropagation()}>
                  <img src={previewAsset.url} className="max-w-full max-h-[85vh] rounded-lg shadow-2xl object-contain bg-black/20" />
                  <div className="mt-4 flex items-center gap-4 bg-black/60 backdrop-blur-xl px-6 py-3 rounded-full border border-white/10 shadow-2xl">
                      <div className="text-white text-sm font-bold border-r border-white/20 pr-4 mr-1">
                          {previewAsset.name}
                      </div>
                      <a href={previewAsset.url} download={previewAsset.name} className="p-2 bg-white/10 hover:bg-indigo-600 text-white rounded-full transition-colors" title="Download">
                          <Download size={20} />
                      </a>
                      <button onClick={() => onDeleteAsset(previewAsset.id)} className="p-2 bg-white/10 hover:bg-rose-600 text-white rounded-full transition-colors" title="Delete">
                          <Trash2 size={20} />
                      </button>
                      <button onClick={() => setPreviewAsset(null)} className="p-2 bg-white/10 hover:bg-slate-600 text-white rounded-full transition-colors" title="Close">
                          <X size={20} />
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};
