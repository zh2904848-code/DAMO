
import React, { useState } from 'react';
import { LayoutTemplate } from '../types';
import { LayoutPreview, COMMON_LAYOUTS } from './LayoutPreview';
import { X, Layout, Ban, ZoomIn, ZoomOut } from 'lucide-react';

interface LayoutSelectorProps {
  onSelect: (layout: LayoutTemplate) => void;
  onClose: () => void;
}

const CATEGORY_ORDER = ['主图', '场景图', '多变体', '对比图', '细节图', '尺寸图', '步骤图', '爆炸图', '通用信息图'];

export const LayoutSelector: React.FC<LayoutSelectorProps> = ({ onSelect, onClose }) => {
  const [scale, setScale] = useState(2); // 1: Small, 2: Medium, 3: Large

  const getGridCols = () => {
    switch(scale) {
      case 1: return 'grid-cols-3 md:grid-cols-4 lg:grid-cols-5';
      case 2: return 'grid-cols-2 md:grid-cols-3 lg:grid-cols-3';
      case 3: return 'grid-cols-1 md:grid-cols-2';
      default: return 'grid-cols-2 md:grid-cols-3';
    }
  };

  return (
    <div 
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-[90vw] h-[90vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/10 bg-slate-950/50 shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
            <div>
              <h3 className="text-xl font-bold text-white flex items-center gap-3">
                <div className="p-2 bg-indigo-500/20 rounded-lg text-indigo-400">
                  <Layout size={20} />
                </div>
                选择布局结构 (Select Layout)
              </h3>
              <p className="text-sm text-slate-400 mt-1">选择一个经过验证的高转化率布局结构。</p>
            </div>

            {/* Zoom Control */}
            <div className="flex items-center gap-3 px-4 py-2 bg-black/20 rounded-full border border-white/5 self-start sm:self-auto">
              <ZoomOut size={14} className="text-slate-500" />
              <input 
                type="range" 
                min="1" 
                max="3" 
                step="1" 
                value={scale} 
                onChange={(e) => setScale(Number(e.target.value))}
                className="w-24 accent-indigo-500 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                title="调整视图大小 (Resize Grid)"
              />
              <ZoomIn size={14} className="text-slate-500" />
            </div>
          </div>
          
          <button 
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-white hover:bg-white/10 rounded-full transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Scrollable Content - Categorized */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-950/30 custom-scrollbar space-y-10">
          {CATEGORY_ORDER.map((category) => {
            const layouts = COMMON_LAYOUTS.filter(l => l.category === category);
            if (!layouts.length) return null;

            return (
              <div key={category} className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <h4 className="text-sm font-bold text-indigo-300 uppercase tracking-wider mb-4 flex items-center gap-2 sticky top-0 bg-slate-900/95 backdrop-blur-md py-3 z-10 w-fit px-4 rounded-r-xl border-l-4 border-indigo-500 shadow-lg -ml-2">
                  {category} <span className="text-slate-600 text-[10px] ml-1">({layouts.length})</span>
                </h4>
                <div className={`grid gap-5 transition-all duration-300 ${getGridCols()}`}>
                  {layouts.map((layout) => (
                    <div 
                      key={layout.id}
                      onClick={() => onSelect(layout)}
                      className="group cursor-pointer bg-slate-900 border border-slate-800 rounded-xl overflow-hidden hover:border-indigo-500 hover:shadow-2xl hover:shadow-indigo-500/20 transition-all duration-300 ease-spring hover:-translate-y-1 flex flex-col"
                    >
                      <div className="relative aspect-square bg-slate-950">
                         <div className="absolute inset-0 p-3">
                            <LayoutPreview layout={layout} className="w-full h-full rounded-lg shadow-inner border border-white/5" />
                         </div>
                         <div className="absolute inset-0 bg-indigo-500/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[1px]">
                            <span className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-xs font-bold shadow-xl transform translate-y-2 group-hover:translate-y-0 transition-all">
                              应用 (Apply)
                            </span>
                         </div>
                      </div>
                      
                      <div className="p-3 flex-1 flex flex-col bg-slate-900/50">
                        <div className="flex items-center justify-between mb-1.5 gap-2">
                          <h4 className="font-bold text-slate-200 text-xs group-hover:text-indigo-400 transition-colors truncate">
                            {layout.name}
                          </h4>
                          <span className="shrink-0 text-[9px] px-1.5 py-0.5 bg-slate-800 text-slate-500 rounded border border-slate-700/50 uppercase font-mono">
                            {layout.type}
                          </span>
                        </div>
                        {scale > 1 && (
                            <p className="text-[10px] text-slate-500 leading-relaxed line-clamp-2">
                            {layout.description}
                            </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer with Cancel Option */}
        <div className="p-4 border-t border-white/10 bg-slate-950/50 flex justify-end gap-3 shrink-0">
           <button 
             onClick={onClose}
             className="px-6 py-2.5 rounded-xl border border-white/10 text-slate-400 hover:text-white hover:bg-white/5 text-xs font-bold transition-all flex items-center gap-2"
           >
              <Ban size={14} />
              取消 (Cancel)
           </button>
        </div>
      </div>
    </div>
  );
};
