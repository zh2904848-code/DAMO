
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Package, Sparkles, Layers, LayoutTemplate as LayoutIcon, Image as ImageIcon, Wand2, Fingerprint, Globe, Search, ExternalLink, Zap, BrainCircuit, Loader2, MonitorPlay, Plus, ArrowDownCircle, Type, ToggleLeft, ToggleRight, Check, Sofa, Users, Palette, Heart, Target, X, Bot, Cpu, BookOpen, Maximize2, History, Save, Trash2, Clock, RotateCcw, AlertTriangle, Scan, ChevronRight, Play, Database, FolderOpen, Tag, ChevronLeft, Link as LinkIcon, ChevronUp, ChevronDown, Copy, Ban, RefreshCw, Square, RectangleHorizontal, RectangleVertical, Smartphone, Monitor, ZoomIn, ZoomOut, Ruler, MapPin, Lightbulb, Sun, Maximize, Scissors, Wind, Code, Contrast, Focus, LayoutGrid, Frame, Compass, ShieldCheck, Activity, Box, Gem, Droplets, Terminal, MousePointer2, Flame, Command, Hash, MonitorSmartphone, MousePointer, ArrowUpRight, Camera, Grid, FileText, ExternalLink as ExtIcon, Brain, Workflow, Dna, Info, Star, Crown, Cable, ShieldAlert } from 'lucide-react';
import { ProductContext, ListingImageConcept, WebSource, FeatureItem, ProjectHistoryItem, LayoutTemplate, LibraryAsset, ReferenceImage, ProductInfoState, VisualSettingsState, VariantProfile, StrategyManifesto } from './types';
import { generateListingStrategy, generateConceptImage, analyzeImageStyle, analyzeBrandStyle, mineSingleFeature, auditGeneratedImage, regenerateSingleConceptStrategy, extractVisualFeatures, forkConceptWithVariant, batchCreateVariantConcepts, generateMoodboardImage, upscaleConceptImage, regenerateCopyOption } from './services/geminiService';
import { storageService } from './services/storageService';
import { ConceptCard } from './components/ConceptCard';
import { LayoutPreview, COMMON_LAYOUTS } from './components/LayoutPreview';
import { LayoutSelector } from './components/LayoutSelector';
import { CustomSelect } from './components/CustomSelect';
import { AssetLibrary } from './components/AssetLibrary';
import { VariantManager } from './components/VariantManager';
import { APlusDesigner, APlusDesignerRef } from './components/APlusDesigner';
import { StoreProvider, useProductInfo, useVisualSettings, useGeneration, INITIAL_PRODUCT_INFO, INITIAL_VISUAL_SETTINGS } from './contexts';
import { STRUCTURAL_TAGS, CORE_VALUES, AESTHETICS, CATEGORY_HIERARCHY, HOUSING_TYPES } from './constants';

// --- STRATEGY MANIFESTO MODAL COMPONENT ---
const StrategicManifestoModal: React.FC<{ manifesto: StrategyManifesto, onClose: () => void, product: ProductContext }> = ({ manifesto, onClose, product }) => {
    const hasDNA = !!product.analyzedStyle && product.analyzedStyle.length > 5;
    const hasAudience = product.audienceIdentity.length > 0;
    const hasMarketing = product.features.some(f => f.marketingAngle);

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/90 backdrop-blur-2xl animate-in fade-in duration-500 p-4 lg:p-10">
            <div className="glass-panel w-full max-w-[1200px] h-[90vh] rounded-[40px] flex flex-col overflow-hidden shadow-[0_0_100px_rgba(99,102,241,0.2)] border-white/10 relative">
                
                {/* Background Decor */}
                <div className="absolute top-0 right-0 p-20 opacity-5 pointer-events-none rotate-12">
                    <BrainCircuit size={400} className="text-indigo-400" />
                </div>

                {/* Modal Header */}
                <div className="px-10 py-8 border-b border-white/5 bg-slate-950/40 shrink-0 flex items-center justify-between relative z-10">
                    <div className="space-y-1">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 bg-indigo-500/20 rounded-xl text-indigo-400">
                                <Scan size={26} strokeWidth={2.5} />
                            </div>
                            <h2 className="text-2xl font-black text-white tracking-tight uppercase tracking-tighter">视觉策略决策矩阵 (Fusion Synthesis Report)</h2>
                        </div>
                        <p className="text-slate-500 text-xs font-bold uppercase tracking-widest ml-14 flex items-center gap-2">
                             <Cable size={14} className="text-emerald-500" /> DNA + Audience + Marketing Integrated
                        </p>
                    </div>
                    <button 
                        onClick={onClose}
                        className="p-3 bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 rounded-2xl transition-all active:scale-90 border border-white/5 shadow-xl"
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Modal Content */}
                <div className="flex-1 overflow-y-auto p-10 lg:px-14 custom-scrollbar relative z-10 space-y-12">
                    
                    {/* Synthesis Overview Bar */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className={`p-4 rounded-2xl border flex items-center gap-4 transition-all ${hasDNA ? 'bg-indigo-500/10 border-indigo-500/30' : 'bg-slate-900 border-white/5 opacity-50'}`}>
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${hasDNA ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-500'}`}><Dna size={20} /></div>
                            <div>
                                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">视觉 DNA 状态</h4>
                                <p className={`text-xs font-bold ${hasDNA ? 'text-indigo-300' : 'text-slate-600'}`}>{hasDNA ? '深度融入决策' : '未导入 (使用标准风格)'}</p>
                            </div>
                        </div>
                        <div className={`p-4 rounded-2xl border flex items-center gap-4 transition-all ${hasAudience ? 'bg-blue-500/10 border-blue-500/30' : 'bg-slate-900 border-white/5 opacity-50'}`}>
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${hasAudience ? 'bg-blue-500 text-white' : 'bg-slate-800 text-slate-500'}`}><Users size={20} /></div>
                            <div>
                                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">受众画像匹配</h4>
                                <p className={`text-xs font-bold ${hasAudience ? 'text-blue-300' : 'text-slate-600'}`}>{hasAudience ? '画像审美对齐' : '未设定'}</p>
                            </div>
                        </div>
                        <div className={`p-4 rounded-2xl border flex items-center gap-4 transition-all ${hasMarketing ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-slate-900 border-white/5 opacity-50'}`}>
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${hasMarketing ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-slate-500'}`}><Zap size={20} /></div>
                            <div>
                                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">营销卖点挖掘</h4>
                                <p className={`text-xs font-bold ${hasMarketing ? 'text-emerald-300' : 'text-slate-600'}`}>{hasMarketing ? '高转化证据链就绪' : '基本描述'}</p>
                            </div>
                        </div>
                    </div>

                    {/* Amazon Compliance Notice for Designers */}
                    <div className="bg-amber-500/5 border border-amber-500/20 rounded-3xl p-6 flex items-start gap-5 animate-in fade-in zoom-in-95 duration-700">
                        <div className="w-12 h-12 bg-amber-500/10 rounded-2xl flex items-center justify-center text-amber-500 shrink-0">
                            <ShieldAlert size={24} />
                        </div>
                        <div className="space-y-1">
                            <h4 className="text-sm font-black text-amber-300 uppercase tracking-widest">合规性避风港协议 (Safe Harbor Protocol)</h4>
                            <p className="text-xs text-slate-400 leading-relaxed max-w-4xl">
                                策略引擎已自动隔离**主图 (MAIN)**。为了确保 100% 亚马逊合规，主图已**彻底屏蔽**品牌 DNA 的材质偏移、特定光影和纹理逻辑，回归标准工业摄影基准。其余副图将完整继承品牌视觉基因以确保转化。
                            </p>
                        </div>
                    </div>

                    {/* Strategy Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                        {/* 1. Visual Logic */}
                        <div className="space-y-4 animate-in slide-in-from-left-4 duration-700 delay-100">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-[0_0_15px_rgba(79,70,229,0.5)]">
                                    <Palette size={20} />
                                </div>
                                <h3 className="text-sm font-black text-white uppercase tracking-[0.2em]">视觉推演 (Visual DNA Fusion)</h3>
                            </div>
                            <div className="space-y-4">
                                <div className="p-6 bg-slate-950/40 rounded-3xl border border-white/5 hover:border-indigo-500/30 transition-all shadow-inner">
                                    <p className="text-sm text-slate-200 leading-relaxed font-medium mb-4 italic">{manifesto.aestheticLogic}</p>
                                    <div className="pt-4 border-t border-white/5">
                                        <p className="text-[11px] text-slate-500 font-bold uppercase mb-2">中文策略参考:</p>
                                        <p className="text-xs text-slate-400 leading-relaxed whitespace-pre-wrap">{manifesto.aestheticLogicCN || '正在深度解析 DNA 关联...'}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 2. Audience Hook */}
                        <div className="space-y-4 animate-in slide-in-from-right-4 duration-700 delay-200">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-[0_0_15px_rgba(37,99,235,0.5)]">
                                    <Users size={20} />
                                </div>
                                <h3 className="text-sm font-black text-white uppercase tracking-[0.2em]">心理钩子 (Audience Hook)</h3>
                            </div>
                            <div className="space-y-4">
                                <div className="p-6 bg-slate-950/40 rounded-3xl border border-white/5 hover:border-blue-500/30 transition-all shadow-inner">
                                    <p className="text-sm text-slate-200 leading-relaxed font-medium mb-4">{manifesto.audienceHook}</p>
                                    <div className="pt-4 border-t border-white/5">
                                        <p className="text-[11px] text-slate-500 font-bold uppercase mb-2">中文解析:</p>
                                        <p className="text-xs text-slate-400 leading-relaxed">{manifesto.audienceHookCN || '翻译解析中...'}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 3. Conversion Path */}
                        <div className="space-y-4 animate-in slide-in-from-left-4 duration-700 delay-300">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-[0_0_15px_rgba(16,185,129,0.5)]">
                                    <Zap size={20} />
                                </div>
                                <h3 className="text-sm font-black text-white uppercase tracking-[0.2em]">转化路径 (Conversion Path)</h3>
                            </div>
                            <div className="space-y-4">
                                <div className="p-6 bg-slate-950/40 rounded-3xl border border-white/5 hover:border-emerald-500/30 transition-all shadow-inner">
                                    <p className="text-sm text-slate-200 leading-relaxed font-medium mb-4">{manifesto.conversionStrategy}</p>
                                    <div className="pt-4 border-t border-white/5">
                                        <p className="text-[11px] text-slate-500 font-bold uppercase mb-2">中文参考:</p>
                                        <p className="text-xs text-slate-400 leading-relaxed">{manifesto.conversionStrategyCN || '翻译解析中...'}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 4. Assets Summary */}
                        <div className="space-y-6 animate-in slide-in-from-right-4 duration-700 delay-400">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-10 h-10 rounded-xl bg-amber-600 flex items-center justify-center text-white shadow-[0_0_15px_rgba(217,119,6,0.5)]">
                                    <Layers size={20} />
                                </div>
                                <h3 className="text-sm font-black text-white uppercase tracking-[0.2em]">资产执行建议 (Execution)</h3>
                            </div>
                            
                            <div className="grid grid-cols-1 gap-4">
                                <div className="p-5 bg-indigo-500/5 rounded-[24px] border border-indigo-500/10 hover:bg-indigo-500/10 transition-colors">
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-3">
                                            <Palette size={14} className="text-indigo-400" />
                                            <h4 className="text-[11px] font-black text-indigo-300 uppercase tracking-widest">配色建议 (Color)</h4>
                                        </div>
                                        {hasDNA && <span className="text-[8px] px-1.5 py-0.5 bg-indigo-500 text-white font-black rounded">DNA_ALIGNED</span>}
                                    </div>
                                    <p className="text-[12px] text-slate-300 leading-relaxed mb-2">{manifesto.colorStrategy}</p>
                                    <p className="text-[11px] text-slate-500 italic">CN: {manifesto.colorStrategyCN}</p>
                                </div>

                                <div className="p-5 bg-blue-500/5 rounded-[24px] border border-blue-500/10 hover:bg-blue-500/10 transition-colors">
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-3">
                                            <Type size={14} className="text-blue-400" />
                                            <h4 className="text-[11px] font-black text-blue-300 uppercase tracking-widest">字体建议 (Typography)</h4>
                                        </div>
                                        <span className="text-[8px] px-1.5 py-0.5 bg-blue-500 text-white font-black rounded">SMART_TYPO</span>
                                    </div>
                                    <p className="text-[12px] text-slate-300 leading-relaxed mb-2">{manifesto.fontStrategy}</p>
                                    <p className="text-[11px] text-slate-500 italic">CN: {manifesto.fontStrategyCN}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Footer Info */}
                    <div className="pt-10 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-6 opacity-60">
                        <div className="flex items-center gap-4">
                            <span className="px-3 py-1 bg-white/5 text-[9px] font-bold text-slate-500 rounded-full border border-white/5">FULL_COMPLIANCE_MODE</span>
                            <span className="px-3 py-1 bg-white/5 text-[9px] font-bold text-slate-500 rounded-full border border-white/5">INDUSTRIAL_PHOTOGRAPHY_STRIKE</span>
                        </div>
                        <p className="text-[9px] font-mono tracking-widest text-slate-500">PRODUCED BY AMZVISIO STRATEGY ENGINE v1.4 - PURE MAIN IMAGE MODE</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- VISUAL DNA COMPONENT ---
const VisualDNADetailView: React.FC<{ rawText: string, onClose: () => void, isAnalyzing: boolean, brandName?: string, imageModelPreference?: string }> = ({ rawText, onClose, isAnalyzing, brandName, imageModelPreference }) => {
    const [activeSubTab, setActiveSubTab] = useState<'dna' | 'moodboard'>('dna');
    const [copiedHex, setCopiedHex] = useState<string | null>(null);
    const [moodImages, setMoodImages] = useState<Record<string, { url?: string, loading?: boolean }>>({});
    const autoGenTriggered = useRef(false);

    const data = useMemo(() => {
        const dna = { 
            vibeHeadline: brandName ? `${brandName} 视觉中枢分析` : '品牌视觉基因解构',
            vibeTags: [] as string[],
            colors: [] as { hex: string, label: string }[], 
            fonts: [
                { name: 'Montserrat', category: 'SANS-SERIF', role: 'Primary Headings and Brand Identity' },
                { name: 'Open Sans', category: 'SANS-SERIF', role: 'Body Copy and Technical Specifications' },
                { name: 'Roboto', category: 'SANS-SERIF', role: 'E-commerce Interface and Navigation' }
            ],
            guide: '',
            moodScenes: [] as { id: string, title: string, desc: string, icon: any }[]
        };
        
        if (!rawText) return dna;
        const cleanTag = (t: string) => t.replace(/[()（）]|\.$|。$/g, '').trim();

        const extractHexes = (text: string): string[] => {
            const hexMatch = text.match(/#[0-9A-Fa-f]{6}/g);
            return hexMatch ? Array.from(new Set(hexMatch)).map(h => h.toUpperCase()) : [];
        };

        const sections = rawText.split('[');
        sections.forEach(section => {
            const content = section.split(']')[1]?.trim() || '';
            if (section.includes('品牌颜色]')) {
                const foundColors = extractHexes(content);
                if (foundColors.length > 0) dna.colors = foundColors.slice(0, 4).map((hex, i) => ({ 
                    hex, 
                    label: ['PRIMARY', 'ACCENT', 'NEUTRAL', 'SUPPORT'][i] || 'VAR'
                }));
            } else if (section.includes('字体风格]')) {
                const parts = content.split(/[，,、\n]/).map(s => s.trim()).filter(s => s.length > 1);
                if (parts[0]) dna.fonts[0].name = cleanTag(parts[0].split('(')[0]);
                if (parts[1]) dna.fonts[1].name = cleanTag(parts[1].split('(')[0]);
            } else if (section.includes('摄影') || section.includes('视觉调性]')) {
                dna.guide = content.replace(/\*\*/g, '');
                const rawTags = content.split(/[，,、\n]/).map(s => s.trim().replace(/\*\*/g, '')).filter(s => s.length > 2);
                dna.vibeTags = rawTags.map(cleanTag).slice(0, 6);
            }
        });

        dna.moodScenes = [
            { id: 'Vibe', title: '核心调性 (Vibe)', desc: dna.vibeTags.slice(0, 2).join(' & ') || 'Atmospheric commercial aesthetic', icon: Heart },
            { id: 'Texture', title: '材质逻辑 (Texture)', desc: '基于材质分析的特定质感体现', icon: Gem },
            { id: 'Lighting', title: '光影叙事 (Lighting)', desc: '品牌特有的光影处理方式', icon: Sun },
            { id: 'Lifestyle', title: '生活切片 (Lifestyle)', desc: '符合品牌调性的使用场景', icon: Sofa }
        ];

        if (dna.colors.length === 0) {
            const allHexes = extractHexes(rawText);
            if (allHexes.length > 0) dna.colors = allHexes.slice(0, 4).map((hex, i) => ({ hex, label: 'BRAND_COLOR' }));
        }

        if (dna.colors.length === 0 && !isAnalyzing) {
            dna.colors = [
                { hex: '#002F6C', label: 'DEEP TECH' },
                { hex: '#00A3E0', label: 'ACCENT BLUE' },
                { hex: '#F8F9FA', label: 'CLEAN WHITE' },
                { hex: '#A5D7E8', label: 'SOFT MIST' }
            ];
        }
        
        return dna;
    }, [rawText, isAnalyzing, brandName]);

    const handleCopy = (hex: string) => {
        navigator.clipboard.writeText(hex);
        setCopiedHex(hex);
        setTimeout(() => setCopiedHex(null), 2000);
    };

    const handleGenerateMoodImage = async (sceneId: string) => {
        setMoodImages(prev => ({ ...prev, [sceneId]: { ...prev[sceneId], loading: true } }));
        try {
            const url = await generateMoodboardImage(rawText, sceneId, imageModelPreference);
            setMoodImages(prev => ({ ...prev, [sceneId]: { url, loading: false } }));
        } catch (e) {
            setMoodImages(prev => ({ ...prev, [sceneId]: { ...prev[sceneId], loading: false } }));
        }
    };

    const handleGenerateAllMoodImages = async () => {
        data.moodScenes.forEach(scene => handleGenerateMoodImage(scene.id));
    };

    useEffect(() => {
        if (!isAnalyzing && rawText && !autoGenTriggered.current) {
            autoGenTriggered.current = true;
            handleGenerateAllMoodImages();
        }
    }, [isAnalyzing, rawText]);

    return (
        <div className="fixed inset-0 z-[100] bg-[#080B14] animate-in fade-in zoom-in-95 duration-500 flex flex-col selection:bg-indigo-500/30">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />

            <div className="flex items-center justify-between px-10 py-5 border-b border-white/5 bg-[#080B14]/80 backdrop-blur-xl relative z-10">
                <div className="flex items-center gap-6">
                    <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-lg text-slate-400 hover:text-white transition-all">
                        <ChevronLeft size={20} />
                    </button>
                    <div className="flex items-center gap-4">
                        <div className="flex gap-1 p-1 bg-white/5 rounded-xl border border-white/5">
                            <button 
                                onClick={() => setActiveSubTab('dna')}
                                className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeSubTab === 'dna' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-white'}`}
                            >
                                视觉 DNA
                            </button>
                            <button 
                                onClick={() => setActiveSubTab('moodboard')}
                                className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeSubTab === 'moodboard' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-white'}`}
                            >
                                情绪版 (Mood Board)
                                { (Object.values(moodImages) as any[]).some(img => img.loading) && <span className="ml-2 w-1.5 h-1.5 bg-indigo-400 rounded-full animate-pulse" /> }
                            </button>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    {activeSubTab === 'moodboard' && !isAnalyzing && (
                        <button 
                            onClick={handleGenerateAllMoodImages}
                            className="px-5 py-2 bg-indigo-600/10 border border-indigo-500/30 text-indigo-400 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all active:scale-95 flex items-center gap-2"
                        >
                            <RefreshCw size={12} /> 重新生成全部意图
                        </button>
                    )}
                    {isAnalyzing && (
                        <div className="flex items-center gap-2 px-3 py-1 bg-indigo-500/10 rounded border border-indigo-500/20 text-indigo-400 text-[9px] font-black tracking-widest animate-pulse">
                            <Loader2 size={10} className="animate-spin" /> ENGINE_ANALYZING
                        </div>
                    )}
                    <button onClick={onClose} className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-[11px] font-bold transition-all active:scale-95 flex items-center gap-2 border border-white/5">
                        <X size={12} className="fill-white" /> 退出
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-10 lg:px-24 lg:py-12 relative z-10">
                <div className="max-w-[1200px] mx-auto">
                    {isAnalyzing ? (
                        <div className="h-[400px] flex flex-col items-center justify-center space-y-4">
                             <div className="w-16 h-16 border-2 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
                             <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.5em]">Deconstructing Visual Identity...</p>
                        </div>
                    ) : activeSubTab === 'dna' ? (
                        <div className="space-y-16 animate-in fade-in duration-500 slide-in-from-bottom-2">
                            <section className="space-y-6">
                                <div className="flex items-center gap-2 text-indigo-500 font-bold text-[10px] uppercase tracking-[0.2em] opacity-80">
                                    <Zap size={14} strokeWidth={3} /> 核心视觉调性
                                </div>
                                <div className="space-y-6">
                                    <h2 className="text-2xl font-bold text-white tracking-tight">
                                        {data.vibeHeadline}
                                    </h2>
                                    <div className="flex flex-wrap gap-2">
                                        {data.vibeTags.length > 0 ? data.vibeTags.map((tag, i) => (
                                            <div key={i} className="px-4 py-2 bg-slate-900/50 border border-white/5 rounded-lg text-[11px] font-bold text-slate-400 uppercase tracking-wider hover:text-indigo-400 hover:border-indigo-500/30 transition-all cursor-default">
                                                {tag}
                                            </div>
                                        )) : (
                                            ['Therapeutic', 'Cooling', 'Reliable', 'Ergonomic', 'Modern-Wellness'].map((tag, i) => (
                                                <div key={i} className="px-4 py-2 bg-slate-900/50 border border-white/5 rounded-lg text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                                                    {tag}
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </section>

                            <section className="space-y-6">
                                <div className="flex items-center gap-2 text-indigo-500 font-bold text-[10px] uppercase tracking-[0.2em] opacity-80">
                                    <Type size={14} strokeWidth={3} /> 品牌字体系统
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {data.fonts.map((f, i) => (
                                        <div key={i} className="bg-slate-900/30 border border-white/5 rounded-xl p-5 flex items-center gap-6 group hover:bg-slate-900/50 transition-all">
                                            <div className="w-12 h-12 rounded-lg bg-indigo-950/30 border border-indigo-500/10 flex items-center justify-center text-indigo-400 font-black text-lg shrink-0">T</div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-3 mb-0.5">
                                                    <h4 className="text-sm font-bold text-white tracking-tight">{f.name}</h4>
                                                    <span className="px-1.5 py-0.5 bg-indigo-600/20 text-indigo-400 text-[8px] font-black rounded uppercase tracking-widest border border-indigo-500/10">{f.category}</span>
                                                </div>
                                                <p className="text-[10px] text-slate-500 font-medium truncate">Role: <span className="text-slate-400 italic">{f.role}</span></p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            <section className="space-y-6">
                                <div className="flex items-center gap-2 text-indigo-500 font-bold text-[10px] uppercase tracking-[0.2em] opacity-80">
                                    <Palette size={14} strokeWidth={3} /> 品牌色值 MATRIX
                                </div>
                                <div className="flex flex-wrap gap-8">
                                    {data.colors.map((c, i) => (
                                        <div key={i} className="space-y-3 group cursor-pointer" onClick={() => handleCopy(c.hex)}>
                                            <div 
                                                className="w-16 h-16 rounded-xl border border-white/10 shadow-lg transition-all duration-500 group-hover:scale-105 group-active:scale-95 ring-offset-4 ring-offset-[#080B14] group-hover:ring-1 ring-indigo-500/30 relative overflow-hidden"
                                                style={{ backgroundColor: c.hex }}
                                            />
                                            <div className="pl-1">
                                                <div className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-tighter transition-colors group-hover:text-indigo-400 flex items-center gap-1">
                                                    {copiedHex === c.hex ? <Check size={8} className="text-emerald-400" /> : <span className="opacity-30">#</span>}
                                                    {c.hex.replace('#', '')}
                                                </div>
                                                <div className="text-[8px] font-black text-slate-600 uppercase tracking-widest mt-0.5 group-hover:text-slate-400 transition-colors">{c.label}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            <section className="space-y-6">
                                <div className="flex items-center gap-2 text-indigo-500 font-bold text-[10px] uppercase tracking-[0.2em] opacity-80">
                                    <Camera size={14} strokeWidth={3} /> 摄影与构图指南
                                </div>
                                <div className="bg-slate-900/20 border border-white/5 rounded-2xl p-8 relative overflow-hidden">
                                    <div className="relative z-10">
                                        <p className="text-[13px] text-slate-400 leading-relaxed font-medium italic opacity-90">
                                            {data.guide || 'Images must feature high-key, clean lighting with a focus on product texture and flexibility. Lifestyle shots should depict users in domestic environments (bedrooms, living rooms) achieving visible relief.'}
                                        </p>
                                    </div>
                                    <ImageIcon size={120} className="absolute -bottom-10 -right-10 text-white/[0.02] -rotate-12" />
                                </div>
                            </section>
                        </div>
                    ) : (
                        <div className="space-y-12 animate-in fade-in duration-500 slide-in-from-bottom-2">
                             <div className="flex flex-col gap-2">
                                <div className="flex items-center gap-2 text-indigo-500 font-bold text-[10px] uppercase tracking-[0.2em] opacity-80">
                                    <Grid size={14} strokeWidth={3} /> 情绪拼贴 (Mood Collage)
                                </div>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h2 className="text-2xl font-bold text-white tracking-tight">视觉意向参考</h2>
                                        <p className="text-xs text-slate-500 max-w-xl">基于品牌 DNA 自动分析并实时渲染。</p>
                                    </div>
                                    { (Object.values(moodImages) as any[]).some(img => img.loading) && (
                                        <div className="flex items-center gap-2 px-4 py-2 bg-indigo-600/10 rounded-full border border-indigo-500/20 text-indigo-400 text-[10px] font-black uppercase tracking-widest animate-pulse">
                                            <Loader2 size={12} className="animate-spin" /> AI_VISUALIZING_INTENT...
                                        </div>
                                    )}
                                </div>
                             </div>

                             <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                                 {data.moodScenes.map((scene, i) => {
                                     const Icon = scene.icon;
                                     const imgState = moodImages[scene.id];
                                     return (
                                        <div key={scene.id} className={`group relative rounded-[28px] overflow-hidden border transition-all duration-500 ${i % 2 === 0 ? 'aspect-[4/5] bg-slate-900/40 border-white/5' : 'aspect-square bg-indigo-900/10 border-indigo-500/10'} hover:-translate-y-2 hover:shadow-2xl hover:border-indigo-500/30`}>
                                            {imgState?.url ? (
                                                <div className="absolute inset-0 z-0">
                                                    <img src={imgState.url} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" alt="" />
                                                    <div className="absolute inset-0 bg-gradient-to-t from-[#080B14] via-transparent to-transparent opacity-60" />
                                                </div>
                                            ) : (
                                                <div className="absolute inset-0 flex items-center justify-center opacity-5 group-hover:opacity-100 group-hover:scale-125 transition-all">
                                                    <Icon size={120} className="rotate-12" />
                                                </div>
                                            )}

                                            {imgState?.loading && (
                                                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm">
                                                    <Loader2 size={24} className="text-indigo-400 animate-spin mb-2" />
                                                    <span className="text-[9px] font-black text-white uppercase tracking-[0.2em]">Visualizing...</span>
                                                </div>
                                            )}

                                            <div className="relative z-10 h-full flex flex-col justify-end p-6">
                                                <div className="mb-4 w-10 h-10 rounded-xl bg-white/5 backdrop-blur-md flex items-center justify-center text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                                    <Icon size={20} />
                                                </div>
                                                <h4 className="text-sm font-bold text-white mb-2 drop-shadow-md">{scene.title}</h4>
                                                <p className="text-[11px] text-slate-300 leading-relaxed font-medium drop-shadow-md">{scene.desc}</p>
                                                
                                                <div className="mt-6 pt-4 border-t border-white/5 opacity-0 group-hover:opacity-100 transition-opacity flex justify-between items-center">
                                                    <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-1 cursor-pointer">
                                                        DNA_ALIGNED <Check size={10} />
                                                    </span>
                                                    <button 
                                                        onClick={() => handleGenerateMoodImage(scene.id)}
                                                        className="p-1.5 rounded-full bg-white/10 text-white hover:bg-indigo-600 transition-all active:scale-90"
                                                        title="Regenerate this scene"
                                                    >
                                                        <RefreshCw size={14} />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                     );
                                 })}
                             </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="px-10 py-6 border-t border-white/5 bg-[#080B14] flex justify-between items-center text-[9px] text-slate-700 font-mono tracking-[0.3em] relative z-10">
                <span>SYSTEM_AUDIT_VERIFIED</span>
                <span className="uppercase">© 2025 AMZVISIO PRO DESIGN ENGINE</span>
            </div>
        </div>
    );
};

// --- CONSTANTS ---

const MARKETPLACE_OPTIONS = [
    { value: 'US', label: '🇺🇸 美国站 (Amazon.com)', description: '高冲击力、直接、现代美式风格' },
    { value: 'JP', label: '🇯🇵 日本站 (Amazon.co.jp)', description: '极其细腻、多图文、清新简约风格' },
    { value: 'UK', label: '🇬🇧 英国站 (Amazon.co.uk)', description: '专业、稳重、品质感强调' },
    { value: 'DE', label: '🇩🇪 德国站 (Amazon.de)', description: '硬核、参数导向、严谨实用风格' },
    { value: 'FR', label: '🇫🇷 法国站 (Amazon.fr)', description: '时尚、浪漫、艺术感与感性并存' },
    { value: 'IT', label: '🇮🇹 意大利站 (Amazon.it)', description: '设计感、色彩丰富、格调导向' },
    { value: 'ES', label: '🇪🇸 西班牙站 (Amazon.es)', description: '热情、生活化、高饱和色彩' },
    { value: 'CA', label: '🇨🇦 加拿大站 (Amazon.ca)', description: '多元化、美式风格为主' },
    { value: 'MX', label: '🇲🇽 墨西哥站 (Amazon.com.mx)', description: '强视觉冲击、家庭导向' },
    { value: 'AU', label: '🇦🇺 澳洲站 (Amazon.com.au)', description: '户外、自然、休闲生活方式' }
];

const IDENTITIES = ["商务精英 (Business Elite)", "户外探险家 (Outdoor Explorer)", "城市旅行人士 (Urban Traveler)", "健身爱好者 (Fitness Enthusiast)", "养宠人士 (Pet Owner)", "美妆博主 (Beauty Guru)", "城市独居/租房党 (City Solo Living/Renter)", "有娃家庭/多口之家 (Family with Kids)", "舒适宅人 (Homebody/Cozy Dweller)"];
const AGE_GROUPS = ["18-24岁 (Gen Z)", "25-40岁 (Millennials)", "41-55岁 (Gen X)", "56-74岁 (Boomers)", "75岁+ (Silver Generation)"];
const GENDER_OPTIONS = [{ value: "Male", label: "男性 (Male)" }, { value: "Female", label: "女性 (Female)" }];

const featureTypeOptions = [
  { value: 'STANDARD', label: '标准功能 (Standard)', description: '普通产品属性或功能' },
  { value: 'USP', label: '核心卖点 (USP)', description: '独特销售主张，差异化优势' }
];

const ASPECT_RATIO_OPTIONS = [
  { value: '1:1', label: '1:1', icon: Square, desc: '方形 (Square)' },
  { value: '16:9', label: '16:9', icon: Monitor, desc: '横屏 (Cinema)' },
  { value: '9:16', label: '9:16', icon: Smartphone, desc: '竖屏 (Story)' },
  { value: '4:3', label: '4:3', icon: RectangleHorizontal, desc: '标准 (Standard)' },
  { value: '3:4', label: '3:4', icon: RectangleVertical, desc: '纵向 (Portrait)' },
];

const STORAGE_KEY = 'amzvisio_product_data';
const HISTORY_KEY = 'amzvisio_history_list';
const LIBRARY_KEY = 'amzvisio_library_assets';

// --- COMPONENTS ---
const Toast: React.FC<{ message: string; type: 'error' | 'success'; onClose: () => void; }> = ({ message, type, onClose }) => (
   <div className={`fixed top-24 right-6 z-[120] px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-right duration-300 border backdrop-blur-md max-w-sm ${type === 'error' ? 'bg-rose-950/80 border-rose-500/30 text-rose-100' : 'bg-emerald-950/80 border-emerald-500/30 text-emerald-100'}`}>
     <div className={`shrink-0 p-1.5 rounded-full ${type === 'error' ? 'bg-rose-500/20' : 'bg-emerald-500/20'}`}>
        {type === 'error' ? <AlertTriangle size={16} /> : <Check size={16} />}
     </div>
     <div className="flex-1 text-sm font-medium leading-tight">{message}</div>
     <button onClick={onClose} className="opacity-60 hover:opacity-100 transition-opacity"><X size={14} /></button>
   </div>
);

const SectionHeader: React.FC<{ icon: React.ElementType, title: string, step: string, color: string, children?: React.ReactNode, isCollapsed?: boolean, onToggle?: () => void }> = ({ icon: Icon, title, step, color, children, isCollapsed, onToggle }) => (
    <div className={`flex items-center justify-between border-b border-white/5 pb-4 mb-5 select-none ${onToggle ? 'cursor-pointer' : ''}`} onClick={onToggle}>
        <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shadow-lg transition-all duration-300 ${color} ${isCollapsed ? 'opacity-80 scale-90' : 'scale-100'}`}>
                {step}
            </div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Icon size={16} className="opacity-80" />
                {title}
            </h2>
        </div>
        <div className="flex items-center gap-3">
             {children}
             {onToggle && (
                 <div className={`p-1.5 rounded-full bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white transition-all duration-300 ${isCollapsed ? 'rotate-180' : 'rotate-0'}`}>
                    <ChevronUp size={16} />
                 </div>
             )}
        </div>
    </div>
);

// --- HELPER FUNCTIONS ---
const calculateTargetDimension = (ratio: string, resolution: string): string => {
  if (ratio === '1:1') {
      if (resolution === '4K') return '4096x4096';
      if (resolution === '2K') return '2048x2048';
      return '1024x1024';
  }
  if (ratio === '16:9') {
      if (resolution === '4K') return '3840x2160';
      if (resolution === '2K') return '2560x1440';
      return '1280x720';
  }
  if (ratio === '9:16') {
      if (resolution === '4K') return '3840x2160'; 
      if (resolution === '2K') return '1440x2560';
      return '720x1280';
  }
  if (ratio === '4:3') {
      if (resolution === '4K') return '4096x3072';
      if (resolution === '2K') return '2048x1536';
      return '1024x768';
  }
  if (ratio === '3:4') {
      if (resolution === '4K') return '3072x4096';
      if (resolution === '2K') return '1536x2048';
      return '768x1024';
  }
  return '1024x1024'; 
};

const MainContent = () => {
  const { info, updateInfo, setInfo } = useProductInfo();
  const { visuals, updateVisuals, setVisuals } = useVisualSettings();
  const { concepts, setConcepts, sources, setSources } = useGeneration();
  
  const [activeTab, setActiveTab] = useState<'generator' | 'assets'>('generator');
  const [loading, setLoading] = useState(false);
  const [strategyManifesto, setStrategyManifesto] = useState<StrategyManifesto | null>(null);
  const [showManifestoModal, setShowManifestoModal] = useState(false);
  const [analysisMode, setAnalysisMode] = useState<'brand' | 'image'>('brand'); 
  const [showDNAFullscreen, setShowDNAFullscreen] = useState(false);
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);
  const [isAnalyzingBrand, setIsAnalyzingBrand] = useState(false);
  const [miningStatus, setMiningStatus] = useState<Record<number, boolean>>({});
  const [isBatchMining, setIsBatchMining] = useState(false);
  const [selectingLayoutForId, setSelectingLayoutForId] = useState<string | null>(null);
  const [linkingFeatureIndex, setLinkingFeatureIndex] = useState<number | null>(null);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({
      dna: false,
      target: false,
      features: false,
      visuals: true, 
      settings: true,
      variants: true
  });
  const [previewReferenceImageId, setPreviewReferenceImageId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<ProjectHistoryItem[]>([]);
  const [notification, setNotification] = useState<{message: string, type: 'error' | 'success'} | null>(null);

  const [skuInput, setSkuInput] = useState('');
  const [isDraggingRef, setIsDraggingRef] = useState(false);
  const [isDraggingStyle, setIsDraggingStyle] = useState(false);
  const [libraryAssets, setLibraryAssets] = useState<LibraryAsset[]>([]);
  const [showAssetPicker, setShowAssetPicker] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<'product_ref' | 'style_ref' | null>(null);
  const [showEvidenceForIndex, setShowEvidenceForIndex] = useState<number | null>(null);
  
  const [isProcessingVariant, setIsProcessingVariant] = useState(false);
  const [aplusState, setAplusState] = useState<any[]>([]); // A+ Slots State
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const styleInputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const strategyAbortController = useRef<AbortController | null>(null);
  const imageAbortControllers = useRef<Map<string, AbortController>>(new Map());
  const aplusRef = useRef<APlusDesignerRef>(null);

  const showNotification = (message: string, type: 'error' | 'success' = 'error') => {
      setNotification({ message, type });
      setTimeout(() => setNotification(prev => (prev?.message === message ? null : prev)), 5000);
  };

  const toggleSection = (sectionId: string) => {
      setCollapsedSections(prev => ({ ...prev, [sectionId]: !prev[sectionId] }));
  };

  const getFullProductContext = (): ProductContext => {
      return { ...info, ...visuals };
  };

  const loadHistoryItem = (item: ProjectHistoryItem) => {
    const { 
        productName, productDimensions, parentCategory, category, features, marketplace, 
        audienceIdentity, audienceGender, audienceAge, audienceValue, includeAesthetic, audienceAesthetic, housingType, 
        ...visualProps 
    } = item.productState;

    setInfo({ 
        productName, productDimensions, parentCategory, category, features, marketplace: marketplace || 'US', 
        audienceIdentity, audienceGender, audienceAge, audienceValue, includeAesthetic, audienceAesthetic, housingType: housingType || '' 
    });
    setVisuals(visualProps as VisualSettingsState);
    setConcepts(item.conceptsState);
    setStrategyManifesto(item.manifestoState || null);
    setSources(item.sourcesState);
    if (item.aplusState && aplusRef.current) {
      aplusRef.current.setSlots(item.aplusState);
    }
    setShowHistory(false);
    showNotification(`已加载项目: ${item.name}`, 'success');
  };

  const deleteHistoryItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("确定删除这条历史记录吗？")) {
      const newHistory = history.filter(h => h.id !== id);
      setHistory(newHistory);
      showNotification("项目已删除", 'success');
    }
  };

  const saveToHistory = () => {
    const product = getFullProductContext();
    const newItem: ProjectHistoryItem = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      name: info.productName || "未命名项目",
      productState: product,
      conceptsState: concepts,
      manifestoState: strategyManifesto || undefined,
      sourcesState: sources,
      aplusState: aplusRef.current?.getSlots()
    };
    setHistory(prev => [newItem, ...prev]);
    showNotification("项目已保存到历史记录", 'success');
  };

  const handleGlobalCancel = () => {
    if (strategyAbortController.current) {
        strategyAbortController.current.abort();
        strategyAbortController.current = null;
    }
    if (aplusRef.current) {
        aplusRef.current.stop();
    }
    setLoading(false);
    showNotification("生成已取消", 'success');
  };

  const canGenerate = !!info.productName && info.productName.trim().length > 0;

  useEffect(() => {
    const initData = async () => {
       try {
           let ws = await storageService.loadWorkspace();
           if (ws) {
               if(ws.product) {
                   const loadedProduct = {...INITIAL_PRODUCT_INFO, ...INITIAL_VISUAL_SETTINGS, ...ws.product};
                   const { 
                       productName, productDimensions, parentCategory, category, features, marketplace, audienceIdentity, audienceGender, audienceAge, audienceValue, includeAesthetic, audienceAesthetic, housingType,
                       ...visualProps
                   } = loadedProduct;

                   setInfo({ productName, productDimensions, parentCategory, category, features, marketplace: marketplace || 'US', audienceIdentity, audienceGender, audienceAge, audienceValue: Array.isArray(audienceValue) ? audienceValue : [audienceValue], includeAesthetic, audienceAesthetic, housingType: housingType || '' });
                   setVisuals(visualProps as VisualSettingsState);
               }
               if(ws.concepts) setConcepts(ws.concepts);
               if(ws.sources) setSources(ws.sources);
               if(ws.manifesto) setStrategyManifesto(ws.manifesto);
               if(ws.aplusState) {
                   setAplusState(ws.aplusState);
                   if (aplusRef.current) aplusRef.current.setSlots(ws.aplusState);
               }
           }

           let hist = await storageService.loadHistory();
           if (hist) setHistory(hist);

           let lib = await storageService.loadLibrary();
           if (hist) setLibraryAssets(lib);
       } catch (err) {
           console.error("Initialization error:", err);
       }
    };
    initData();
  }, []);

  useEffect(() => {
      const timer = setTimeout(() => {
          const product = getFullProductContext();
          storageService.saveWorkspace({ product, concepts, sources, manifesto: strategyManifesto, aplusState });
      }, 1000); 
      return () => clearTimeout(timer);
  }, [info, visuals, concepts, sources, strategyManifesto, aplusState]);

  useEffect(() => { storageService.saveHistory(history); }, [history]);
  useEffect(() => { storageService.saveLibrary(libraryAssets); }, [libraryAssets]);

  const handleAddAsset = (file: File) => {
    if (file.size > 10 * 1024 * 1024) return showNotification("图片太大 (Max 10MB)", 'error');
    const reader = new FileReader();
    reader.onload = () => {
        const newAsset: LibraryAsset = {
            id: Date.now().toString() + Math.random(),
            name: file.name,
            url: reader.result as string,
            createdAt: Date.now()
        };
        setLibraryAssets(prev => [newAsset, ...prev]);
        showNotification("素材已上传", 'success');
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteAsset = (id: string) => {
      if (window.confirm("确定删除此素材吗？")) setLibraryAssets(prev => prev.filter(a => a.id !== id));
  };

  const handlePickAsset = (asset: LibraryAsset) => {
      if (pickerTarget === 'product_ref') {
          if (visuals.referenceImages.length >= 10) {
              showNotification("最多上传 10 张", 'error');
          } else {
             const newRef: ReferenceImage = {
                 id: Date.now().toString() + Math.random(),
                 url: asset.url,
                 description: ''
             };
              updateVisuals({ referenceImages: [...visuals.referenceImages, newRef] });
              showNotification("已从库中选择", 'success');
          }
      } else if (pickerTarget === 'style_ref') {
          updateVisuals({ styleReferenceImage: asset.url });
          showNotification("已设置风格参考图", 'success');
      }
      setShowAssetPicker(false);
      setPickerTarget(null);
  };

  const handleResetProject = () => { 
      if (window.confirm("确定要新建项目吗？这将清空当前所有内容 (Project Reset)")) { 
          setInfo(JSON.parse(JSON.stringify(INITIAL_PRODUCT_INFO))); 
          setVisuals(JSON.parse(JSON.stringify(INITIAL_VISUAL_SETTINGS))); 
          setConcepts([]); 
          setSources([]); 
          setStrategyManifesto(null);
          setSkuInput(''); 
          if (aplusRef.current) aplusRef.current.reset();
          showNotification("项目已重置 (Project Reset)", 'success');
      } 
  };
  
  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) return showNotification('无效图片格式', 'error');
    if (visuals.referenceImages.length >= 10) return showNotification("最多上传 10 张", 'error');
    const reader = new FileReader();
    reader.onloadend = () => {
        const newRef: ReferenceImage = {
            id: Date.now().toString() + Math.random(),
            url: reader.result as string,
            description: ''
        };
        updateVisuals({ referenceImages: [...visuals.referenceImages, newRef] });
    };
    reader.readAsDataURL(file);
  };
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => { if (e.target.files) Array.from(e.target.files).forEach(processFile); };
  const handleRemoveImage = (idx: number) => {
      const newImages = visuals.referenceImages.filter((_, i) => i !== idx);
      updateVisuals({ referenceImages: newImages });
  };

  const handleUpdateReferenceDescription = (id: string, desc: string) => {
      updateVisuals({
          referenceImages: visuals.referenceImages.map(img => img.id === id ? { ...img, description: desc } : img)
      });
  };

  const handleNextRefImage = (e: React.MouseEvent) => {
      e.stopPropagation();
      const currentIdx = visuals.referenceImages.findIndex(img => img.id === previewReferenceImageId);
      const nextIdx = (currentIdx + 1) % visuals.referenceImages.length;
      setPreviewReferenceImageId(visuals.referenceImages[nextIdx].id);
  };
  const handlePrevRefImage = (e: React.MouseEvent) => {
      e.stopPropagation();
      const currentIdx = visuals.referenceImages.findIndex(img => img.id === previewReferenceImageId);
      const prevIdx = (currentIdx - 1 + visuals.referenceImages.length) % visuals.referenceImages.length;
      setPreviewReferenceImageId(visuals.referenceImages[prevIdx].id);
  };

  const handleLinkRefImage = (refIndex: number) => {
    if (linkingFeatureIndex === null) return;
    const tag = ` @Ref_Image_${refIndex + 1}`;
    const currentDesc = info.features[linkingFeatureIndex].description || '';
    handleFeatureChange(linkingFeatureIndex, 'description', currentDesc + tag);
    setLinkingFeatureIndex(null);
    showNotification(`已关联参考图 #${refIndex + 1}`, 'success');
  };
  
  const handleToggleText = (id: string) => {
      setConcepts(prev => {
          const newConcepts = [...prev];
          const idx = newConcepts.findIndex(c => c.id === id);
          if (idx !== -1) {
              const currentVal = newConcepts[idx].includeText !== undefined ? newConcepts[idx].includeText : visuals.includeText;
              newConcepts[idx].includeText = !currentVal;
          }
          return newConcepts;
      });
  };

  const handleUpdateConceptVisuals = (id: string, updates: Partial<ListingImageConcept>) => {
      setConcepts(prev => {
          const newConcepts = [...prev];
          const idx = newConcepts.findIndex(c => c.id === id);
          if (idx !== -1) {
              newConcepts[idx] = { ...newConcepts[idx], ...updates };
          }
          return newConcepts;
      });
  };
  
  const handleToggleTag = (tagValue: string) => {
      if (!previewReferenceImageId) return;
      const img = visuals.referenceImages.find(i => i.id === previewReferenceImageId);
      if (!img) return;
      
      const currentDesc = img.description || '';
      let newDesc = currentDesc;
      
      if (currentDesc.includes(tagValue)) {
          newDesc = currentDesc.replace(tagValue, '').replace(/\s+/g, ' ').trim();
      } else {
          newDesc = `${currentDesc} ${tagValue}`.trim();
      }
      
      handleUpdateReferenceDescription(previewReferenceImageId, newDesc);
  };

  const onDragOverRef = (e: React.DragEvent) => { e.preventDefault(); setIsDraggingRef(true); };
  const onDragLeaveRef = (e: React.DragEvent) => { e.preventDefault(); setIsDraggingRef(false); };
  const onDropRef = (e: React.DragEvent) => {
     e.preventDefault(); setIsDraggingRef(false);
     if(e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        Array.from(e.dataTransfer.files).forEach(processFile);
     }
  };

  const handleStyleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if (file) { const reader = new FileReader(); reader.onloadend = () => updateVisuals({ styleReferenceImage: reader.result as string }); reader.readAsDataURL(file); } };
  
  const onDragOverStyle = (e: React.DragEvent) => { e.preventDefault(); setIsDraggingStyle(true); };
  const onDragLeaveStyle = (e: React.DragEvent) => { e.preventDefault(); setIsDraggingStyle(false); };
  const onDropStyle = (e: React.DragEvent) => {
     e.preventDefault(); setIsDraggingStyle(false);
     const file = e.dataTransfer.files?.[0];
     if(file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => updateVisuals({ styleReferenceImage: reader.result as string });
        reader.readAsDataURL(file);
     }
  };
  const onPasteRef = (e: React.ClipboardEvent<HTMLDivElement>) => {
     const items = e.clipboardData?.items;
     if (items && items.length > 0) {
        let handled = false;
        Array.from(items).forEach((it) => {
           if (it.type.startsWith('image/')) {
              const file = it.getAsFile();
              if (file) { processFile(file); handled = true; }
           }
        });
        if (handled) return;
     }
     const files = e.clipboardData?.files;
     if (files && files.length > 0) {
        Array.from(files).forEach((f) => processFile(f));
     }
  };
  const onPasteStyle = (e: React.ClipboardEvent<HTMLDivElement>) => {
     const items = e.clipboardData?.items;
     if (items && items.length > 0) {
        for (const it of Array.from(items)) {
           if (it.type.startsWith('image/')) {
              const file = it.getAsFile();
              if (file) {
                 const reader = new FileReader();
                 reader.onloadend = () => updateVisuals({ styleReferenceImage: reader.result as string });
                 reader.readAsDataURL(file);
                 return;
              }
           }
        }
     }
     const file = e.clipboardData?.files?.[0];
     if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => updateVisuals({ styleReferenceImage: reader.result as string });
        reader.readAsDataURL(file);
     }
  };

  const handleAnalyzeImageStyle = async () => {
    if (!visuals.styleReferenceImage) return showNotification("请上传参考图", 'error');
    setIsAnalyzingImage(true);
    setShowDNAFullscreen(true);
    try { const k = await analyzeImageStyle(visuals.styleReferenceImage); updateVisuals({ analyzedStyle: k }); } catch (e) { showNotification("风格提取失败", 'error'); } finally { setIsAnalyzingImage(false); }
  };

  const handleAnalyzeBrand = async () => {
    const input = visuals.referenceBrand;
    if (!input) return showNotification("请输入品牌名、官网或 Amazon 链接", 'error');
    setIsAnalyzingBrand(true);
    setShowDNAFullscreen(true);
    try { const d = await analyzeBrandStyle(input); updateVisuals({ analyzedStyle: d }); } catch (e) { showNotification("品牌分析失败", 'error'); } finally { setIsAnalyzingBrand(false); }
  };

  const handleFeatureChange = (idx: number, field: keyof FeatureItem, val: string) => { const n = [...info.features]; n[idx] = { ...n[idx], [field]: val }; updateInfo({ features: n }); };
  const handleAddFeature = () => updateInfo({ features: [...info.features, { description: '', marketingAngle: '', emotionalValue: '', featureType: 'STANDARD' }] });
  const handleRemoveFeature = (idx: number) => { if (info.features.length > 1) updateInfo({ features: info.features.filter((_, i) => i !== idx) }); };
  
  const handleMineSingle = async (idx: number) => {
    if (!info.parentCategory) return showNotification("请先选择类目", 'error');
    setMiningStatus(p => ({ ...p, [idx]: true }));
    try {
      const product = getFullProductContext();
      const res = await mineSingleFeature(product, idx);
      const nf = [...info.features]; nf[idx] = { ...nf[idx], ...res }; updateInfo({ features: nf });
    } catch (e) { showNotification("挖掘失败", 'error'); } finally { setMiningStatus(p => ({ ...p, [idx]: false })); }
  };

  const handleBatchMine = async () => {
    if (!info.parentCategory) return showNotification("请先选择类目", 'error');
    const indices = info.features.map((f, i) => f.description ? i : -1).filter(i => i !== -1);
    if (!indices.length) return showNotification("请输入至少一个卖点", 'error');
    setIsBatchMining(true);
    const ns = { ...miningStatus }; indices.forEach(i => ns[i] = true); setMiningStatus(ns);
    try {
       const product = getFullProductContext();
       const res = await Promise.all(indices.map(i => mineSingleFeature(product, i).then(r => ({ i, r })).catch(() => ({ i, r: null }))));
       const nf = [...info.features];
       res.forEach(({ i, r }) => { if (r) nf[i] = { ...nf[i], ...r }; });
       updateInfo({ features: nf });
       showNotification("批量分析完成", 'success');
    } catch (e) { showNotification("批量分析出错", 'error'); } finally { setIsBatchMining(false); setMiningStatus({}); }
  };

  const handleGenerateStrategy = async () => {
    if (!canGenerate) return;
    const controller = new AbortController();
    strategyAbortController.current = controller;
    setLoading(true); setSources([]);
    try {
      const product = { 
          ...getFullProductContext(),
          analyzedStyle: visuals.analyzedStyle 
      };
      const { concepts: c, sources: s, manifesto: m } = await generateListingStrategy(product, { signal: controller.signal });
      setConcepts(c); setSources(s); setStrategyManifesto(m); setActiveTab('generator');
      showNotification("视觉矩阵生成成功", 'success');
      
      if (resultsRef.current) {
          resultsRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    } catch (e: any) { 
      if (e.name !== 'AbortError') showNotification(e.message || "生成失败", 'error'); 
    } finally { 
      setLoading(false); strategyAbortController.current = null;
    }
  };

  

  const handleGenerateImage = async (id: string, isRetouch: boolean = false) => {
    const idx = concepts.findIndex(c => c.id === id); if (idx === -1) return;
    if (imageAbortControllers.current.has(id)) imageAbortControllers.current.get(id)?.abort();
    const controller = new AbortController();
    imageAbortControllers.current.set(id, controller);

    setConcepts(p => { const n = [...p]; n[idx].isGeneratingImage = true; n[idx].isRetouching = isRetouch; return n; });
    try {
      const product = getFullProductContext();
      const layoutId = concepts[idx].selectedLayoutId;
      const layout = layoutId ? COMMON_LAYOUTS.find(l => l.id === layoutId) : undefined;
      const { url } = await generateConceptImage(concepts[idx], product, layout, { signal: controller.signal, isHighEndRetouch: isRetouch });
      setConcepts(p => { const n = [...p]; n[idx].generatedImageUrl = url; n[idx].isGeneratingImage = false; n[idx].isRetouching = false; return n; });
    } catch (e: any) { 
        if (e.name !== 'AbortError') showNotification("图片生成失败", 'error');
        setConcepts(p => { const n = [...p]; n[idx].isGeneratingImage = false; n[idx].isRetouching = false; return n; }); 
    } finally {
        imageAbortControllers.current.delete(id);
    }
  };

  const handleGenerateAllImages = async () => {
    const conceptsToGenerate = concepts.filter(c => !c.generatedImageUrl && !c.isGeneratingImage);
    conceptsToGenerate.forEach((concept, index) => {
        setTimeout(() => handleGenerateImage(concept.id), index * 800); 
    });
  };

  const handleAuditImage = async (id: string) => {
    const idx = concepts.findIndex(c => c.id === id); if (idx === -1) return;
    setConcepts(p => { const n = [...p]; n[idx].isAuditing = true; return n; });
    try {
      const product = getFullProductContext(); 
      const res = await auditGeneratedImage(concepts[idx].generatedImageUrl!, concepts[idx], product);
      setConcepts(p => { 
        const n = [...p]; 
        n[idx].isAuditing = false; 
        n[idx].auditResult = res; 
        n[idx].auditScore = res.overallScore; 
        return n; 
      });
    } catch (e) { setConcepts(p => { const n = [...p]; n[idx].isAuditing = false; return n; }); }
  };

  const handleRegenerateConceptStrategy = async (id: string) => {
    const idx = concepts.findIndex(c => c.id === id); if (idx === -1) return;
    setConcepts(p => { const n = [...p]; n[idx].isRegeneratingStrategy = true; return n; });
    try {
      const product = getFullProductContext();
      const res = await regenerateSingleConceptStrategy(concepts[idx], product);
      setConcepts(p => { const n = [...p]; n[idx] = { ...n[idx], ...res, isRegeneratingStrategy: false }; return n; });
    } catch (e) { setConcepts(p => { const n = [...p]; n[idx].isRegeneratingStrategy = false; return n; }); }
  };
  
  const handleUpdateCopy = (id: string, optIdx: number, field: keyof any, val: string | string[]) => {
    setConcepts(p => { const n = [...p]; const i = n.findIndex(c => c.id === id); if(i!==-1 && n[i].copyOptions) n[i].copyOptions![optIdx] = {...n[i].copyOptions![optIdx], [field]: val}; return n; });
  };
  const handleSelectCopy = (id: string, optIdx: number) => {
    setConcepts(p => { const n = [...p]; const i = n.findIndex(c => c.id === id); if(i!==-1) n[i].selectedCopyIndex = optIdx; return n; });
  };
  
  const handleRegenerateCopy = async (id: string, optIdx: number) => {
    const idx = concepts.findIndex(c => c.id === id); if (idx === -1) return;
    try {
        const product = getFullProductContext();
        const copyLabel = concepts[idx].copyOptions![optIdx].label;
        const newOption = await regenerateCopyOption(concepts[idx], copyLabel, product);
        setConcepts(p => { 
            const n = [...p]; 
            const i = n.findIndex(c => c.id === id); 
            if(i !== -1 && n[i].copyOptions) {
                const newOpts = [...n[i].copyOptions!];
                newOpts[optIdx] = newOption;
                n[i].copyOptions = newOpts;
            }
            return n; 
        });
        showNotification("文案已重新生成", 'success');
    } catch (e) {
        showNotification("文案生成失败", 'error');
    }
  };

  const handleSelectLayout = (l: LayoutTemplate) => {
     if(selectingLayoutForId) {
        setConcepts(p => { const n = [...p]; const i = n.findIndex(c => c.id === selectingLayoutForId); if(i!==-1) n[i].selectedLayoutId = l.id; return n; });
        setSelectingLayoutForId(null);
     }
  };
  const handleRemoveLayout = (id: string) => {
    setConcepts(p => { const n = [...p]; const i = n.findIndex(c => c.id === id); if(i !== -1) n[i].selectedLayoutId = undefined; return n; });
  };



  const handleGlobalResize = (newWidth: number) => updateVisuals({ globalImageColumnWidth: newWidth });
  const handleAspectRatioChange = (ratio: string) => {
      const newDim = calculateTargetDimension(ratio, visuals.imageResolution || '2K');
      updateVisuals({ aspectRatio: ratio as any, targetDimension: newDim });
  };
  const handleResolutionChange = (res: string) => {
      const newDim = calculateTargetDimension(visuals.aspectRatio, res);
      updateVisuals({ imageResolution: res as any, targetDimension: newDim });
  };

  const handleAnalyzeVariantImage = async (file: File): Promise<string> => {
      const reader = new FileReader();
      return new Promise((resolve) => {
          reader.onload = async () => {
              const base64 = reader.result as string;
              try {
                  const desc = await extractVisualFeatures(base64);
                  resolve(`${desc.name}: ${desc.description}`);
              } catch (e) { resolve(""); }
          };
          reader.readAsDataURL(file);
      });
  };

  const handleUpscale = async (id: string) => {
    const idx = concepts.findIndex(c => c.id === id); if (idx === -1) return;
    setConcepts(p => { const n = [...p]; n[idx].isUpscaling = true; return n; });
    try {
        const product = getFullProductContext();
        const { url } = await upscaleConceptImage(concepts[idx].generatedImageUrl!, concepts[idx], product);
        setConcepts(p => { 
            const n = [...p]; 
            n[idx].generatedImageUrl = url; 
            n[idx].isUpscaling = false; 
            return n; 
        });
        showNotification("4K无损放大完成", 'success');
    } catch (e) {
        setConcepts(p => { const n = [...p]; n[idx].isUpscaling = false; return n; });
        showNotification("放大失败，请重试", 'error');
    }
  };

  const handleForkConcept = async (id: string, variantDesc: string, variantImage?: string) => {
      const idx = concepts.findIndex(c => c.id === id);
      if (idx === -1) return;
      setConcepts(p => { const n = [...p]; n[idx].isForking = true; return n; });
      try {
          const partialNewConcept = await forkConceptWithVariant(concepts[idx], variantDesc);
          const newConcept: ListingImageConcept = { ...concepts[idx], ...partialNewConcept, id: Date.now().toString(), generatedImageUrl: undefined, isGeneratingImage: false, isRetouching: false, isForking: false, isRegeneratingStrategy: false, variantRefImage: variantImage, order: concepts[idx].order };
          setConcepts(p => { const n = [...p]; n[idx].isForking = false; n.splice(idx + 1, 0, newConcept); return n; });
      } catch (e) { setConcepts(p => { const n = [...p]; n[idx].isForking = false; return n; }); }
  };

  const handleAddVariants = (newVariantsData: { name: string; description: string; image?: string }[]) => {
      const newVariants: VariantProfile[] = newVariantsData.map(v => ({ id: Date.now().toString() + Math.random().toString(36).substr(2, 9), name: v.name, description: v.description, referenceImage: v.image }));
      updateVisuals({ variants: [...(visuals.variants || []), ...newVariants] });
  };

  const handleRemoveVariant = (id: string) => updateVisuals({ variants: (visuals.variants || []).filter(v => v.id !== id) });

  const handleBatchGenerateVariant = async (variant: VariantProfile) => {
      setIsProcessingVariant(true);
      try {
          const newConcepts = await batchCreateVariantConcepts(concepts.filter(c => !c.variantId), variant);
          setConcepts(prev => [...prev, ...newConcepts]);
      } finally { setIsProcessingVariant(false); }
  };

  const parentCategoryOptions = Object.keys(CATEGORY_HIERARCHY).map(c => ({ value: c, label: c.split(' (')[0] }));
  const subCategoryOptions = info.parentCategory && CATEGORY_HIERARCHY[info.parentCategory] ? CATEGORY_HIERARCHY[info.parentCategory].map(s => ({ value: s, label: s.split(': ')[1] || s })) : [];
  const identityOptions = IDENTITIES.map(id => ({ value: id, label: id }));
  const ageOptions = AGE_GROUPS.map(a => ({ value: a, label: a.split(' (')[0] }));
  const strategyModelOptions = [ 
      { value: "gemini-3-pro-preview", label: "Gemini 3.0 Pro" }, 
      { value: "gemini-3-flash-preview", label: "Gemini 3.0 Flash" },
      { value: "gpt-4o", label: "GPT-4o (OpenAI)", disabled: true },
      { value: "claude-3-5-sonnet", label: "Claude 3.5 Sonnet (Anthropic)", disabled: true },
      { value: "deepseek-v3", label: "DeepSeek V3 (DeepSeek)", disabled: true }
  ];
  const imageModelOptions = [ 
      { value: "gemini-3-pro-image-preview", label: "Nano Banana Pro" }, 
      { value: "gemini-2.5-flash-image", label: "Nano Banana" },
      { value: "midjourney-v6", label: "Midjourney V6", disabled: true },
      { value: "flux-pro", label: "Flux Pro", disabled: true },
      { value: "dall-e-3", label: "DALL-E 3 (OpenAI)", disabled: true }
  ];
  const aspectRatioSelectOptions = ASPECT_RATIO_OPTIONS.map(opt => ({ value: opt.value, label: opt.value, description: opt.desc }));
  const currentPreviewRefImage = visuals.referenceImages.find(img => img.id === previewReferenceImageId);

  // Evidence Modal Data
  const evidenceFeature = showEvidenceForIndex !== null ? info.features[showEvidenceForIndex] : null;
  const splitBilingual = (raw?: string) => {
    const text = (raw || '').trim();
    if (!text) return { en: '', cn: '' };
    const idx = text.search(/[\u4e00-\u9fff]/);
    if (idx === -1) return { en: text, cn: '' };
    return { en: text.slice(0, idx).trim(), cn: text.slice(idx).trim() };
  };
  const isAmazonSourceUri = (uri: string): boolean => {
    try {
      const host = new URL(uri).hostname.toLowerCase();
      if (host === 'amzn.to' || host === 'a.co') return true;
      return host.includes('amazon.');
    } catch {
      return false;
    }
  };
  const hasAmazonSource = (feature: typeof evidenceFeature): boolean => {
    return !!feature?.sources?.some(s => isAmazonSourceUri(s.uri));
  };
  const sanitizeAmazonWording = (raw?: string): string => {
    let text = (raw || '').trim();
    if (!text) return '';
    text = text.replace(/Found on\s*\[?\s*Amazon[^\]\:]*\s*\]?\s*:/gi, 'Found on [Major Marketplace]:');
    text = text.replace(/From\s*\[?\s*Amazon[^\]\:]*\s*\]?\s*:/gi, 'From [Major Marketplace]:');
    text = text.replace(/\bAmazon(\.com)?\b/gi, 'major marketplace');
    text = text.replace(/\bAmazon\s*(US|UK|DE|FR|CA|JP|IT|ES|AU)\b/gi, 'major marketplace');
    text = text.replace(/亚马逊/g, '主流电商平台');
    text = text.replace(/(美亚|英亚|德亚|日亚|法亚|意亚|西亚|加亚|澳亚)/g, '主流电商平台');
    return text;
  };
  const evidenceSplit = splitBilingual(evidenceFeature?.painPointEvidence);
  const evidenceENRaw = evidenceSplit.en || evidenceFeature?.painPointEvidence || '';
  const evidenceCNRaw = evidenceFeature?.painPointEvidenceCN || evidenceSplit.cn;
  const evidenceShouldGateAmazon = evidenceFeature ? !hasAmazonSource(evidenceFeature) : false;
  const evidenceEN = evidenceShouldGateAmazon ? sanitizeAmazonWording(evidenceENRaw) : evidenceENRaw;
  const evidenceCN = evidenceShouldGateAmazon ? sanitizeAmazonWording(evidenceCNRaw) : evidenceCNRaw;

  // Split concepts into Hero (Main) and Support sections
  const heroConcept = concepts.find(c => c.type === 'MAIN');
  const supportConcepts = concepts.filter(c => c.id !== heroConcept?.id);

  const isDNAReady = !!visuals.analyzedStyle && visuals.analyzedStyle.length > 5;
  const isAudienceReady = info.audienceIdentity.length > 0;
  const isFeaturesReady = info.features.some(f => f.description.trim().length > 0);

  return (
    <div className="min-h-screen text-slate-200 font-sans selection:bg-indigo-500/30">
      {notification && <Toast message={notification.message} type={notification.type} onClose={() => setNotification(null)} />}
      
      <style>{`
        @keyframes scan {
          0% { top: -10%; opacity: 0; }
          20% { opacity: 1; }
          80% { opacity: 1; }
          100% { top: 110%; opacity: 0; }
        }
        .animate-scan {
          position: absolute;
          left: 0;
          right: 0;
          height: 2px;
          background: linear-gradient(to right, transparent, #6366f1, transparent);
          box-shadow: 0 0 15px #6366f1, 0 0 30px #6366f1;
          animation: scan 2s linear infinite;
          pointer-events: none;
          z-index: 20;
        }
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 8s linear infinite;
        }
      `}</style>

      <header className="fixed top-0 left-0 right-0 z-[60] glass-panel border-b border-white/5 shadow-sm">
        <div className="max-w-[1800px] mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-indigo-500/20 active:scale-95 transition-transform border border-white/10"><Package size={20} /></div>
            <div><h1 className="font-bold text-lg tracking-tight text-white leading-none">AmzVisio <span className="text-indigo-400 font-extrabold">Pro</span></h1><p className="text-[9px] text-slate-500 uppercase tracking-widest font-semibold mt-0.5">Visual Architect AI</p></div>
          </div>
          <nav className="flex gap-1 bg-white/5 p-1 rounded-full border border-white/5 backdrop-blur-sm">
            {['generator', 'assets'].map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab as any)} className={`px-6 py-1.5 rounded-full text-xs font-bold transition-all duration-300 active:scale-95 ${activeTab === tab ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>{tab === 'generator' ? '视觉策划生成' : '资源中心'}</button>
            ))}
          </nav>
          
          <div className="flex items-center gap-4">
             <div className="hidden lg:flex items-center gap-3 bg-slate-950/50 border border-white/10 rounded-full px-3 py-1.5 shadow-inner">
                {loading && (
                    <button 
                        onClick={handleGlobalCancel}
                        className="p-1 rounded-full bg-rose-500/20 text-rose-500 hover:bg-rose-500 hover:text-white transition-all active:scale-90 group/cancel mr-1 animate-pulse"
                        title="取消生成 (Cancel)"
                    >
                        <X size={14} />
                    </button>
                )}
                
                <div className="flex items-center gap-1.5">
                    <Brain size={14} className="text-indigo-400" />
                    <span className="text-[10px] font-black text-indigo-300 uppercase tracking-tighter">
                        {visuals.strategyModelPreference.includes('pro') ? '3-PRO' : '3-FLASH'}
                    </span>
                </div>

                <div className="w-px h-3 bg-white/10"></div>

                <div className="flex items-center gap-1.5">
                    <ImageIcon size={14} className="text-emerald-400" />
                    <span className="text-[10px] font-black text-emerald-300 uppercase tracking-tighter">
                        {visuals.imageModelPreference.includes('pro') ? '3-PRO' : 'NANO'}
                        <span className="ml-1 text-slate-500 font-bold opacity-80">({visuals.imageResolution})</span>
                    </span>
                </div>
             </div>

             <div className="flex items-center gap-2">
                <button onClick={() => setShowHistory(true)} className="p-2.5 rounded-full hover:bg-white/5 text-slate-400 hover:text-white transition-all active:scale-90" title="历史记录"><History size={18} /></button>
                <button onClick={saveToHistory} className="p-2.5 rounded-full hover:bg-white/5 text-slate-400 hover:text-emerald-400 transition-all active:scale-90" title="保存项目"><Save size={18} /></button>
                <button onClick={handleResetProject} className="p-2.5 rounded-full hover:bg-white/5 text-slate-400 hover:text-rose-400 transition-all active:scale-90" title="重置"><RotateCcw size={18} /></button>
             </div>
          </div>
        </div>
      </header>

      <main className="pt-24 pb-20 max-w-[1800px] mx-auto px-6">
        {activeTab === 'generator' ? (
          <div className="space-y-8">
            <div className="glass-panel rounded-2xl p-1.5 flex gap-3 items-center shadow-lg relative overflow-hidden group transition-all duration-500 ease-spring hover:-translate-y-1 hover:shadow-indigo-500/10">
                <div className="flex-1 relative group/input">
                  <div className="absolute top-1/2 -translate-y-1/2 left-4 text-indigo-400 pointer-events-none"><Globe size={16} /></div>
                  <input type="text" value={skuInput} onChange={(e) => setSkuInput(e.target.value)} className="w-full bg-slate-900/50 border border-transparent rounded-xl pl-11 pr-4 py-3.5 text-sm text-indigo-200 placeholder-indigo-400/40 outline-none focus:bg-slate-900/80 focus:border-indigo-500/30 transition-all font-mono tracking-wide shadow-inner" placeholder="输出产品 SKU，快速同步基本资料（从飞书导入）..." />
                </div>
                <button className="px-6 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-900/20 flex items-center gap-2 transition-all mr-0.5 active:scale-95 ease-spring hover:-translate-y-0.5 border border-indigo-500/50"><Zap size={16} className="fill-white" /> 飞书导入</button>
            </div>

            {/* STEP 01: PRODUCT DNA */}
            <div className="glass-panel rounded-3xl p-6 lg:p-8 shadow-2xl relative overflow-hidden group transition-all duration-500 ease-spring hover:-translate-y-1 hover:shadow-2xl hover:border-white/10">
               <SectionHeader icon={Fingerprint} title="产品基因库 (Product DNA)" step="01" color="bg-indigo-500 text-white" isCollapsed={collapsedSections['dna']} onToggle={() => toggleSection('dna')} />
               <div className={`space-y-6 relative z-10 transition-all duration-500 ease-in-out overflow-hidden ${collapsedSections['dna'] ? 'max-h-0 opacity-0' : 'max-h-[2000px] opacity-100'}`}>
                 <div 
                    className={`bg-slate-950/30 rounded-2xl p-5 border transition-all outline-none ${isDraggingRef ? 'border-indigo-500 bg-indigo-500/10' : 'border-white/5 hover:border-white/10'}`} 
                    onDragOver={onDragOverRef} 
                    onDragLeave={onDragLeaveRef} 
                    onDrop={onDropRef} 
                    onPaste={onPasteRef}
                    tabIndex={0}
                 >
                     <div className="grid grid-cols-5 md:grid-cols-10 gap-3 relative">
                        {visuals.referenceImages.map((img, idx) => (
                          <div key={img.id} className="relative aspect-square rounded-xl overflow-hidden group/img cursor-zoom-in border border-white/10 transition-all duration-300 ease-spring hover:-translate-y-1 hover:shadow-lg" onClick={() => { setPreviewReferenceImageId(img.id); }}><img src={img.url} className="w-full h-full object-cover" /><button onClick={(e) => { e.stopPropagation(); handleRemoveImage(idx); }} className="absolute top-1 right-1 z-20 bg-black/60 hover:bg-rose-500 text-white p-1.5 rounded-full transition-all backdrop-blur-md border border-white/10 shadow-md opacity-80 hover:opacity-100"><X size={12} /></button></div>
                        ))}
                        {visuals.referenceImages.length < 10 && (<div onClick={() => fileInputRef.current?.click()} className="aspect-square rounded-xl border-2 border-dashed border-white/10 flex flex-col items-center justify-center cursor-pointer hover:border-indigo-500/50 hover:bg-indigo-500/5 transition-all group/add active:scale-95 bg-slate-900/20"><Plus className="text-slate-500 group-hover/add:text-indigo-400 mb-1" size={24} /><input type="file" ref={fileInputRef} className="hidden" accept="image/*" multiple onChange={handleImageUpload} /></div>)}
                     </div>
                  </div>
                  <div className="space-y-5">
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        <div className="space-y-2 md:col-span-2"><label className="text-xs font-bold text-slate-400 uppercase tracking-wider">产品名称</label><input type="text" value={info.productName} onChange={e => updateInfo({productName: e.target.value})} className="w-full bg-slate-950/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:bg-slate-900 focus:border-indigo-500/50 outline-none placeholder-slate-600" placeholder="例如：Anker 737 充电宝" /></div>
                        <div className="space-y-2"><label className="text-xs font-bold text-slate-400 uppercase tracking-wider">产品尺寸</label><input type="text" value={info.productDimensions || ''} onChange={e => updateInfo({productDimensions: e.target.value})} className="w-full bg-slate-950/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:bg-slate-900 focus:border-indigo-500/50 outline-none placeholder-slate-600" placeholder="L x W x H (cm)" /></div>
                     </div>
                     <div className="space-y-2"><label className="text-xs font-bold text-slate-400 uppercase tracking-wider">类目</label><div className="flex gap-2"><div className="flex-1"><CustomSelect value={info.parentCategory} onChange={val => updateInfo({parentCategory: val, category: ''})} options={parentCategoryOptions} /></div><div className="flex-1"><CustomSelect value={info.category} onChange={val => updateInfo({category: val})} options={subCategoryOptions} disabled={!info.parentCategory} /></div></div></div>
                  </div>
               </div>
            </div>

            {/* STEP 02: TARGET AUDIENCE */}
            <div className="glass-panel rounded-3xl p-6 lg:p-8 shadow-2xl relative overflow-hidden group transition-all duration-500 ease-spring hover:-translate-y-1 hover:shadow-2xl hover:border-white/10">
                <SectionHeader icon={Users} title="目标受众分析 (Target Audience Analysis)" step="02" color="bg-indigo-500 text-white" isCollapsed={collapsedSections['target']} onToggle={() => toggleSection('target')} />
                <div className={`space-y-8 relative z-10 transition-all duration-500 ease-in-out overflow-hidden ${collapsedSections['target'] ? 'max-h-0 opacity-0' : 'max-h-[1600px] opacity-100'}`}>
                   <div className="grid grid-cols-2 md:grid-cols-12 gap-5">
                      <div className="col-span-2 md:col-span-12 space-y-2"><label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5"><MapPin size={12} className="text-indigo-400" /> 目标站点</label><CustomSelect value={info.marketplace} onChange={val => updateInfo({ marketplace: val })} options={MARKETPLACE_OPTIONS} /></div>
                      <div className="col-span-2 md:col-span-5 space-y-2"><label className="text-xs font-bold text-slate-400 uppercase tracking-wider">核心角色 (最多3项)</label><CustomSelect value={info.audienceIdentity} onChange={val => updateInfo({audienceIdentity: val})} options={identityOptions} multiple={true} max={3} /></div>
                      <div className="col-span-2 md:col-span-4 space-y-2"><label className="text-xs font-bold text-slate-400 uppercase tracking-wider">年龄段</label><CustomSelect value={info.audienceAge} onChange={val => updateInfo({audienceAge: val})} options={ageOptions} /></div>
                      <div className="col-span-2 md:col-span-3 space-y-2"><label className="text-xs font-bold text-slate-400 uppercase tracking-wider">性别</label><div className="flex gap-2 h-[42px]">{GENDER_OPTIONS.map(g => (<button key={g.value} onClick={() => { const ns = info.audienceGender.includes(g.value) ? info.audienceGender.filter(x => x !== g.value) : [...info.audienceGender, g.value]; updateInfo({audienceGender: ns}); }} className={`flex-1 rounded-xl text-xs font-bold border transition-all active:scale-95 ${info.audienceGender.includes(g.value) ? 'bg-indigo-500 text-white border-indigo-400 shadow-lg shadow-indigo-500/20' : 'bg-slate-950/30 text-slate-500 border-white/5 hover:bg-white/5'}`}>{g.label.charAt(0)}</button>))}</div></div>
                   </div>

                   <div className="space-y-4">
                      {info.includeAesthetic ? (
                        <div className="animate-in fade-in slide-in-from-top-2 space-y-4">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-2">
                                <Sofa size={14} /> 家居风格与审美偏好 (Aesthetic & Style)
                                </label>
                                <button onClick={() => updateInfo({ includeAesthetic: false, audienceAesthetic: '' })} className="text-[10px] font-bold text-slate-500 hover:text-rose-400 flex items-center gap-1 transition-colors"><X size={12} /> 关闭配置</button>
                            </div>
                            
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                {AESTHETICS.map((styleStr) => {
                                    const [namePart, descPart] = styleStr.split(' - ');
                                    const isSelected = info.audienceAesthetic === namePart;
                                    return (
                                    <button 
                                        key={namePart}
                                        onClick={() => updateInfo({ audienceAesthetic: isSelected ? '' : namePart })}
                                        className={`
                                        relative flex flex-col text-left p-4 rounded-2xl border transition-all duration-300 group
                                        ${isSelected 
                                            ? 'bg-indigo-600/20 border-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.3)]' 
                                            : 'bg-slate-950/40 border-white/5 hover:border-white/10 hover:bg-white/[0.02]'}
                                        `}
                                    >
                                        <div className={`text-xs font-bold mb-1 transition-colors ${isSelected ? 'text-white' : 'text-slate-300 group-hover:text-white'}`}>
                                            {namePart}
                                        </div>
                                        <div className={`text-[9px] leading-tight transition-colors ${isSelected ? 'text-indigo-200' : 'text-slate-500'}`}>
                                            {descPart}
                                        </div>
                                        {isSelected && (
                                        <div className="absolute top-2 right-2">
                                            <div className="w-4 h-4 bg-indigo-500 rounded-full flex items-center justify-center text-white shadow-lg">
                                                <Check size={10} strokeWidth={4} />
                                            </div>
                                        </div>
                                        )}
                                    </button>
                                    );
                                })}
                            </div>

                            <div className="mt-4 space-y-2">
                                <label className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider">居住环境与房屋类型 (Housing Type & Space)</label>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                    {HOUSING_TYPES.map((typeStr) => {
                                        const [namePart, descPart] = typeStr.split(' - ');
                                        const isSelected = info.housingType === namePart;
                                        return (
                                        <button
                                            key={namePart}
                                            onClick={() => updateInfo({ housingType: isSelected ? '' : namePart })}
                                            className={`
                                            relative flex flex-col text-left p-4 rounded-2xl border transition-all duration-300 group
                                            ${isSelected 
                                                ? 'bg-emerald-600/20 border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.3)]' 
                                                : 'bg-slate-950/40 border-white/5 hover:border-white/10 hover:bg-white/[0.02]'}
                                            `}
                                        >
                                            <div className={`text-xs font-bold mb-1 transition-colors ${isSelected ? 'text-white' : 'text-slate-300 group-hover:text-white'}`}>
                                                {namePart}
                                            </div>
                                            <div className={`text-[9px] leading-tight transition-colors ${isSelected ? 'text-emerald-200' : 'text-slate-500'}`}>
                                                {descPart}
                                            </div>
                                            {isSelected && (
                                            <div className="absolute top-2 right-2">
                                                <div className="w-4 h-4 bg-emerald-500 rounded-full flex items-center justify-center text-white shadow-lg">
                                                    <Check size={10} strokeWidth={4} />
                                                </div>
                                            </div>
                                            )}
                                        </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                      ) : (
                        <div onClick={() => updateInfo({ includeAesthetic: true })} className="border-2 border-dashed border-white/10 rounded-2xl h-32 flex flex-col items-center justify-center gap-2 hover:bg-white/[0.03] hover:border-indigo-500/40 transition-all cursor-pointer group/aes">
                            <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-slate-500 group-hover/aes:bg-indigo-600 group-hover/aes:text-white transition-all mb-1">
                                <Sofa size={20} />
                            </div>
                            <h4 className="text-xs font-bold text-slate-400 group-hover/aes:text-white transition-colors">开启家居风格与审美偏好</h4>
                            <p className="text-[10px] text-slate-600">锁定特定的室内装潢或生活方式场景基调。</p>
                        </div>
                      )}
                   </div>
                </div>
            </div>

            {/* STEP 03: SELLING POINT TRANSLATOR */}
            <div className="glass-panel rounded-3xl p-6 lg:p-8 shadow-2xl transition-all duration-500 ease-spring hover:-translate-y-1 hover:shadow-2xl hover:border-white/10">
               <SectionHeader icon={BrainCircuit} title="买点翻译器 (Selling Point Translator)" step="03" color="bg-indigo-500 text-white" isCollapsed={collapsedSections['features']} onToggle={() => toggleSection('features')}><button onClick={(e) => {e.stopPropagation(); handleBatchMine()}} disabled={isBatchMining} className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 active:scale-95 ${isBatchMining ? 'bg-indigo-900/50 text-indigo-500' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg'}`}>{isBatchMining ? <Loader2 size={12} className="animate-spin" /> : <Zap size={12} />} 一键分析</button></SectionHeader>
               <div className={`space-y-4 overflow-hidden transition-all duration-500 ease-in-out ${collapsedSections['features'] ? 'max-h-0 opacity-0' : 'max-h-[2000px] opacity-100'}`}>
                  <div className="max-h-[600px] overflow-y-auto pr-2 custom-scrollbar axis-y">
                     {info.features.map((feature, idx) => (
                        <div key={idx} className="bg-slate-950/30 hover:bg-slate-950/50 border border-white/5 rounded-2xl p-4 transition-all duration-300 ease-spring hover:-translate-y-1 hover:shadow-lg group mb-4 last:mb-0 hover:border-white/10">
                           <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2 flex-1 mr-4">
                                <span className="w-5 h-5 rounded bg-white/10 flex items-center justify-center text-[10px] font-bold text-slate-300">{idx + 1}</span>
                                <div className="flex-1 max-w-[140px]">
                                    <CustomSelect value={feature.featureType || 'STANDARD'} onChange={val => handleFeatureChange(idx, 'featureType', val)} options={featureTypeOptions} className="text-[10px]" />
                                </div>
                              </div>
                              <div className="flex gap-1">
                                <button onClick={() => setLinkingFeatureIndex(idx)} className={`p-1.5 rounded text-indigo-400 hover:bg-indigo-500/10 hover:text-white active:scale-90 transition-transform ${feature.description.includes('@Ref_Image') ? 'bg-indigo-500/20' : ''}`} title="关联参考图"><LinkIcon size={12} /></button>
                                <button onClick={() => handleMineSingle(idx)} className={`p-1.5 rounded active:scale-90 transition-transform ${miningStatus[idx] ? 'text-indigo-400 animate-pulse' : 'text-slate-500 hover:text-white hover:bg-white/10'}`} title="一键翻译与卖点挖掘"><Sparkles size={12} /></button>
                                
                                <button 
                                    onClick={() => setShowEvidenceForIndex(idx)} 
                                    disabled={!feature.painPointEvidence && !feature.painPointEvidenceCN && (!feature.sources || feature.sources.length === 0)}
                                    className={`p-1.5 rounded active:scale-90 transition-transform ${(feature.painPointEvidence || feature.painPointEvidenceCN || (feature.sources && feature.sources.length > 0)) ? 'text-amber-400 hover:bg-amber-500/10' : 'text-slate-600 opacity-30 cursor-not-allowed'}`}
                                    title="查看市场调研证据与来源链接"
                                >
                                    <BookOpen size={12} />
                                </button>

                                {idx > 0 && <button onClick={() => handleRemoveFeature(idx)} className="p-1.5 text-slate-600 hover:text-rose-500 rounded active:scale-90 transition-transform"><X size={12} /></button>}
                           </div>
                           </div>
                           
                           <textarea value={feature.description} onChange={e => handleFeatureChange(idx, 'description', e.target.value)} placeholder="输入参数或点击 🔗 关联图片..." className="w-full bg-black/20 border border-white/5 rounded-lg px-3 py-2 text-xs text-white focus:bg-black/40 focus:border-indigo-500/50 outline-none h-12 resize-none transition-all shadow-inner mb-2" />
                           
                           {(feature.marketingAngle || feature.marketingAngleCN || feature.emotionalValue || feature.emotionalValueCN) && (
                               <div className="space-y-3 animate-in fade-in">
                                   <div className="grid grid-cols-2 gap-3">
                                       {(feature.marketingAngle || feature.marketingAngleCN) && (() => {
                                           const split = splitBilingual(feature.marketingAngle);
                                           const en = split.en || feature.marketingAngle || '';
                                           const cn = feature.marketingAngleCN || split.cn;
                                           return (
                                           <div className="bg-indigo-950/30 border border-indigo-500/30 rounded-xl p-3 shadow-inner">
                                               <label className="text-[9px] font-bold text-indigo-400 uppercase block mb-1 flex items-center gap-1"><Sparkles size={10} /> 营销角度 (Marketing Angle)</label>
                                               <div className="space-y-3">
                                                   <p className="text-[10px] text-slate-300 leading-tight whitespace-pre-wrap">{en}</p>
                                                   {cn && (
                                                       <div className="pt-3 border-t border-indigo-500/10">
                                                           <div className="text-[9px] font-black text-indigo-300/80 uppercase tracking-[0.16em] mb-1">
                                                               中文翻译
                                                           </div>
                                                           <p className="text-[10px] text-slate-300/80 leading-tight whitespace-pre-wrap">{cn}</p>
                                                       </div>
                                                   )}
                                               </div>
                                           </div>
                                           );
                                       })()}
                                       {(feature.emotionalValue || feature.emotionalValueCN) && (() => {
                                           const split = splitBilingual(feature.emotionalValue);
                                           const en = split.en || feature.emotionalValue || '';
                                           const cn = feature.emotionalValueCN || split.cn;
                                           return (
                                           <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-xl p-3 shadow-inner">
                                               <label className="text-[9px] font-bold text-emerald-400 uppercase block mb-1 flex items-center gap-1"><Heart size={10} /> 情绪价值 (Emotional Value)</label>
                                               <div className="space-y-3">
                                                   <p className="text-[10px] text-slate-300 leading-tight whitespace-pre-wrap">{en}</p>
                                                   {cn && (
                                                       <div className="pt-3 border-t border-emerald-500/10">
                                                           <div className="text-[9px] font-black text-emerald-300/80 uppercase tracking-[0.16em] mb-1">
                                                               中文翻译
                                                           </div>
                                                           <p className="text-[10px] text-slate-300/80 leading-tight whitespace-pre-wrap">{cn}</p>
                                                       </div>
                                                   )}
                                               </div>
                                           </div>
                                           );
                                       })()}
                                   </div>
                               </div>
                           )}
                        </div>
                     ))}
                  </div>
                  <button onClick={handleAddFeature} className="w-full py-3 border border-dashed border-white/10 rounded-xl text-slate-500 hover:text-white hover:border-indigo-500/50 hover:bg-indigo-500/5 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-[0.95] ease-spring hover:-translate-y-0.5"><Plus size={14} /> 添加卖点</button>
               </div>
            </div>

            {/* STEP 04: VISUAL STYLE DNA */}
            <div className="glass-panel rounded-3xl p-6 lg:p-8 shadow-2xl relative overflow-hidden group transition-all duration-500 ease-spring hover:-translate-y-1 hover:shadow-2xl hover:border-white/10">
                <SectionHeader icon={Palette} title="视觉基因提取 (Visual Style DNA)" step="04" color="bg-indigo-500 text-white" isCollapsed={collapsedSections['visuals']} onToggle={() => toggleSection('visuals')} />
                <div className={`transition-all duration-500 ease-in-out overflow-hidden ${collapsedSections['visuals'] ? 'max-h-0 opacity-0' : 'max-h-[1200px] opacity-100'}`}>
                   <div className="mt-2 space-y-5">
                        <div className="animate-in fade-in slide-in-from-top-2 space-y-6 bg-indigo-900/10 border border-indigo-500/20 p-6 lg:p-8 rounded-[32px] relative overflow-hidden">
                           <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                              <div className="space-y-1"><label className="text-sm font-black text-indigo-400 uppercase tracking-[0.2em] flex items-center gap-2"><Palette size={16} /> 视觉基因提取</label><p className="text-[11px] text-slate-500 font-medium">输入品牌名或上传参考图，AI 将自动分析其视觉法则 (上传图片可开启像素级风格克隆)。</p></div>
                              <div className="flex bg-slate-950/80 p-1 rounded-xl border border-white/10 self-start md:self-auto">{['brand', 'image'].map(m => (<button key={m} onClick={() => setAnalysisMode(m as any)} className={`px-5 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all active:scale-95 ${analysisMode === m ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-white'}`}>{m === 'brand' ? '品牌解构' : '样本克隆'}</button>))}</div>
                           </div>
                           <div className="grid grid-cols-1 gap-4">
                                {analysisMode === 'brand' ? (
                                    <div className="flex gap-2 relative">
                                        <div className={`flex-1 relative group overflow-hidden rounded-2xl border transition-all ${isAnalyzingBrand ? 'border-indigo-500/50 shadow-[0_0_20px_rgba(99,102,241,0.2)]' : 'border-white/10'}`}>
                                            {isAnalyzingBrand && <div className="animate-scan" />}
                                            <div className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${isAnalyzingBrand ? 'text-indigo-400' : 'text-slate-500'}`}><Search size={16} /></div>
                                            <input 
                                                type="text" 
                                                value={visuals.referenceBrand} 
                                                onChange={e => updateVisuals({referenceBrand: e.target.value})} 
                                                placeholder="输入品牌名称、官网或 Amazon 商品链接..." 
                                                className="w-full bg-slate-950/40 border-none rounded-2xl pl-12 pr-4 py-4 text-sm text-white focus:bg-slate-950 outline-none focus:ring-0" 
                                                onKeyDown={(e) => e.key === 'Enter' && handleAnalyzeBrand()} 
                                            />
                                        </div>
                                        <button 
                                            onClick={handleAnalyzeBrand} 
                                            disabled={isAnalyzingBrand || !visuals.referenceBrand} 
                                            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-8 rounded-2xl text-xs font-black uppercase tracking-widest active:scale-95 transition-all shadow-xl flex items-center gap-2 whitespace-nowrap"
                                        >
                                            {isAnalyzingBrand ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} className="fill-white" />} 启动基因提取
                                        </button>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <div 
                                            onClick={() => !visuals.styleReferenceImage && styleInputRef.current?.click()} 
                                            className={`relative h-40 border-2 border-dashed rounded-[24px] flex flex-col items-center justify-center cursor-pointer transition-all duration-500 ease-spring group overflow-hidden outline-none ${isDraggingStyle ? 'border-indigo-500 bg-indigo-500/10' : 'border-white/10 hover:border-white/5 hover:border-indigo-500/40'}`} 
                                            onDragOver={onDragOverStyle} 
                                            onDragLeave={onDragLeaveStyle} 
                                            onDrop={onDropStyle} 
                                            onPaste={onPasteStyle}
                                            tabIndex={0}
                                        >
                                            <input type="file" style={{display:'none'}} ref={styleInputRef} accept="image/*" onChange={handleStyleImageUpload} />
                                            {visuals.styleReferenceImage ? (
                                                <><img src={visuals.styleReferenceImage} className="w-full h-full object-cover opacity-60" /><div className="absolute inset-0 flex items-center justify-center gap-3 backdrop-blur-sm bg-black/20"><button onClick={(e) => {e.stopPropagation(); handleAnalyzeImageStyle();}} className="bg-indigo-600 text-white px-6 py-3 rounded-2xl text-xs font-black shadow-2xl flex items-center gap-2 active:scale-95 transition-all hover:bg-indigo-500"><Scan size={16} /> 启动基因提取</button><button onClick={(e) => {e.stopPropagation(); updateVisuals({styleReferenceImage: undefined});}} className="bg-black/60 hover:bg-rose-500 text-white p-3 rounded-full active:scale-90 transition-all border border-white/10 shadow-xl"><X size={20} /></button></div></>
                                            ) : (
                                                <div className="text-center space-y-3"><div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto"><ImageIcon size={32} className="text-slate-500" /></div><div className="px-4"><span className="text-xs font-black uppercase tracking-widest text-slate-400 group-hover:text-white transition-colors block">上传参考图 (开启像素级风格克隆)</span></div></div>
                                            )}
                                        </div>
                                    </div>
                                )}
                           </div>
                           {visuals.analyzedStyle && (<div className="pt-6 border-t border-white/5 animate-in fade-in slide-in-from-bottom-2"><div className="flex items-center justify-between p-4 bg-indigo-600/10 border border-indigo-500/20 rounded-2xl group/link cursor-pointer" onClick={() => setShowDNAFullscreen(true)}><div className="flex items-center gap-4"><div><h4 className="text-xs font-bold text-white flex items-center gap-2">已提炼品牌视觉 DNA <Check size={14} className="text-emerald-400"/></h4><p className="text-[10px] text-indigo-300 opacity-60">点击查看沉浸式品牌法则手册</p></div></div><ArrowUpRight size={20} className="text-indigo-400 group-hover/link:translate-x-1 group-hover/link:-translate-y-1 transition-transform" /></div></div>)}
                        </div>
                   </div>
                </div>
            </div>

            {showDNAFullscreen && (<VisualDNADetailView rawText={visuals.analyzedStyle || ''} isAnalyzing={isAnalyzingBrand || isAnalyzingImage} brandName={visuals.referenceBrand} imageModelPreference={visuals.imageModelPreference} onClose={() => setShowDNAFullscreen(false)} />)}

            {/* STEP 05: VISUAL VARIANT CENTER */}
            <VariantManager variants={visuals.variants || []} onAddVariants={handleAddVariants} onRemoveVariant={handleRemoveVariant} onBatchGenerate={handleBatchGenerateVariant} isProcessing={isProcessingVariant} isCollapsed={collapsedSections['variants']} onToggle={() => toggleSection('variants')} />

            {/* STEP 06: GENERATION PARAMETERS */}
            <div className="glass-panel rounded-3xl p-6 lg:p-8 shadow-2xl space-y-6 transition-all duration-500 ease-spring hover:-translate-y-1 hover:shadow-2xl hover:border-white/10">
               <SectionHeader icon={MonitorPlay} title="生成参数配置 (Settings & Output)" step="06" color="bg-indigo-500 text-white" isCollapsed={collapsedSections['settings']} onToggle={() => toggleSection('settings')} />
               <div className={`transition-all duration-500 ease-in-out overflow-hidden ${collapsedSections['settings'] ? 'max-h-0 opacity-0' : 'max-h-[1000px] opacity-100'}`}>
                   
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="md:col-span-1 space-y-5">
                          <div className="space-y-2"><label className="text-xs font-bold text-slate-500 uppercase tracking-wider">策略模型</label><CustomSelect value={visuals.strategyModelPreference} onChange={val => updateVisuals({strategyModelPreference: val as any})} options={strategyModelOptions} /></div>
                          <div className="space-y-2"><label className="text-xs font-bold text-slate-500 uppercase tracking-wider">绘图模型</label><CustomSelect value={visuals.imageModelPreference} onChange={val => updateVisuals({imageModelPreference: val as any})} options={imageModelOptions} /></div>
                      </div>
                      <div className="md:col-span-1 space-y-4">
                         <div className="space-y-2"><label className="text-xs font-bold text-slate-400 uppercase tracking-wider">画布比例</label><CustomSelect value={visuals.aspectRatio} onChange={(val) => handleAspectRatioChange(val)} options={aspectRatioSelectOptions} /></div>
                         <div className="space-y-2"><label className="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5"><Maximize2 size={12} /> 画质精度</label><div className="flex bg-slate-950/30 p-1 rounded-xl border border-white/10">{['1K', '2K', '4K'].map(res => (<button key={res} onClick={() => handleResolutionChange(res)} className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg transition-all active:scale-95 ${visuals.imageResolution === res ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}>{res}</button>))}</div></div>
                      </div>

                   </div>
               </div>
            </div>

            <div className="glass-panel rounded-3xl p-6 flex flex-col items-center gap-5 shadow-2xl transition-all duration-500 ease-spring hover:-translate-y-1 hover:shadow-indigo-500/20 border-t border-white/10">
                <div className="w-full p-6 bg-slate-950/40 rounded-[32px] border border-white/5 flex flex-col md:flex-row items-center gap-8 shadow-inner overflow-hidden relative">
                     <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none"><Workflow size={80} className="text-indigo-500" /></div>
                     <div className="flex-1 space-y-4 relative z-10">
                         <h5 className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] flex items-center gap-2">
                             <Workflow size={14} /> 策略合成实验室 (Fusion Readiness)
                         </h5>
                         <div className="flex flex-wrap gap-4">
                             <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all ${isDNAReady ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300' : 'bg-white/5 border-white/5 text-slate-600'}`}>
                                 <Dna size={14} className={isDNAReady ? 'animate-spin-slow' : ''} />
                                 <span className="text-[10px] font-bold">视觉 DNA {isDNAReady ? '已就绪' : '未导入'}</span>
                             </div>
                             <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all ${isAudienceReady ? 'bg-blue-500/20 border-blue-500/40 text-blue-300' : 'bg-white/5 border-white/5 text-slate-600'}`}>
                                 <Users size={14} />
                                 <span className="text-[10px] font-bold">目标画像 {isAudienceReady ? '已匹配' : '未设定'}</span>
                             </div>
                             <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all ${isFeaturesReady ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'bg-white/5 border-white/5 text-slate-600'}`}>
                                 <Sparkles size={14} />
                                 <span className="text-[10px] font-bold">营销卖点 {isFeaturesReady ? '已挖掘' : '未输入'}</span>
                             </div>
                         </div>
                     </div>
                     <div className="shrink-0 text-center md:text-right space-y-1 relative z-10">
                         <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">综合预测转化率提升</p>
                         <p className="text-3xl font-black text-indigo-400 italic">+{isDNAReady && isAudienceReady && isFeaturesReady ? '35' : isFeaturesReady ? '15' : '5'}%</p>
                     </div>
                </div>

                <div className="flex flex-col items-center gap-4 w-full max-w-xl">
                    <div className="flex items-center p-1 rounded-full bg-slate-950 border border-white/10 relative shadow-inner w-fit mx-auto">
                        <button onClick={() => updateVisuals({ generateFullStrategy: false })} className={`px-6 py-2 rounded-full text-xs font-bold transition-all relative z-10 active:scale-95 ${!visuals.generateFullStrategy ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-white'}`}>精准模式</button>
                        <button onClick={() => updateVisuals({ generateFullStrategy: true })} className={`px-6 py-2 rounded-full text-xs font-bold transition-all relative z-10 active:scale-95 ${visuals.generateFullStrategy ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-white'}`}>矩阵模式</button>
                    </div>
                    
                    <div className="flex flex-col items-center gap-2 mb-2 p-4 bg-white/5 border border-white/5 rounded-2xl w-full">
                        <div className="flex items-center justify-between w-full border-b border-white/5 pb-3 mb-1">
                            <div className="flex items-center gap-2">
                                <div className={`p-1.5 rounded-lg ${visuals.lifestylePriorityMode ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-500'}`}>
                                    <Sofa size={14} />
                                </div>
                                <div className="flex flex-col text-left">
                                    <span className="text-xs font-bold text-white tracking-wide">全场景叙事表达 (Lifestyle Narrative)</span>
                                    <span className="text-[10px] text-slate-500">开启后，除主图外其余图片将优先在真实场景中演示卖点</span>
                                </div>
                            </div>
                            <button 
                                onClick={() => updateVisuals({ lifestylePriorityMode: !visuals.lifestylePriorityMode })}
                                className={`w-10 h-5 rounded-full p-0.5 transition-colors ${visuals.lifestylePriorityMode ? 'bg-emerald-600' : 'bg-slate-700'}`}
                            >
                                <div className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${visuals.lifestylePriorityMode ? 'translate-x-5' : 'translate-x-0'}`} />
                            </button>
                        </div>

                        
                        
                        
                    </div>
                </div>

                <button onClick={handleGenerateStrategy} disabled={loading || !canGenerate} className={`w-full max-w-xl py-4 rounded-2xl text-sm font-bold uppercase tracking-widest transition-all duration-500 ease-spring hover:-translate-y-1 flex items-center justify-center gap-3 relative overflow-hidden group active:scale-[0.98] ${(loading || !canGenerate) ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white shadow-2xl'}`}>{loading ? <Loader2 className="animate-spin" /> : <Wand2 />}{loading ? '正在合成视觉与策略方案...' : '生成品牌视觉资产矩阵'}</button>
            </div>
            
            {/* A+ 页面构建引擎位置调整：放在“视觉策划方案”之后以保持层级 */}

            {concepts.length > 0 && (
               <div ref={resultsRef} className="pt-8 space-y-12 animate-in fade-in slide-in-from-bottom-10 duration-700">
                  
                  <div className="flex items-center gap-6">
                    <div className="h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent flex-1"></div>
                    <div className="flex items-center gap-4">
                        <h2 className="text-xl font-bold text-white uppercase tracking-widest flex items-center gap-3">
                            <div className="p-2 bg-indigo-500/20 rounded-lg text-indigo-400 border border-indigo-500/20"><Layers size={20} /></div>
                            视觉策划方案
                        </h2>
                        {strategyManifesto && (
                            <button 
                                onClick={() => setShowManifestoModal(true)}
                                className="group flex items-center gap-2 px-4 py-2 bg-indigo-600/10 hover:bg-indigo-600 text-indigo-400 hover:text-white rounded-xl border border-indigo-500/20 transition-all duration-300 shadow-lg active:scale-95"
                            >
                                <BrainCircuit size={18} className="group-hover:animate-pulse" />
                                <span className="text-[11px] font-black uppercase tracking-widest">查看决策矩阵报告</span>
                            </button>
                        )}
                    </div>
                    <div className="h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent flex-1"></div>
                  </div>

                  {/* --- HERO IMAGE SECTION (THE MAIN LISTING IMAGE) --- */}
                  {heroConcept && (
                      <div className="space-y-6 animate-in fade-in slide-in-from-top-4 duration-1000">
                         <div className="flex items-center gap-3 px-1">
                            <div className="p-1.5 bg-amber-500/20 rounded-lg text-amber-500">
                                <Crown size={18} fill="currentColor" />
                            </div>
                            <h3 className="text-sm font-black text-amber-400 uppercase tracking-[0.2em]">Listing Hero Shot (核心主图)</h3>
                           <button
                               onClick={() => updateVisuals({ mainImageSceneMode: !visuals.mainImageSceneMode })}
                               className={`ml-3 px-3 py-1 rounded-full text-[10px] font-bold border transition-all flex items-center gap-1.5 ${visuals.mainImageSceneMode ? 'bg-amber-500/20 text-amber-400 border-amber-500/50' : 'bg-white/5 text-slate-500 border-white/5 hover:text-white'}`}
                               title={visuals.mainImageSceneMode ? "已开启场景化主图模式" : "点击开启场景化主图模式 (非白底)"}
                           >
                               {visuals.mainImageSceneMode ? <Check size={12} strokeWidth={3} /> : <div className="w-3 h-3 rounded-full border-2 border-slate-600" />}
                               {visuals.mainImageSceneMode ? 'SCENE MODE ON' : 'STUDIO WHITE BG'}
                           </button>
                           <div className="h-px bg-amber-500/20 flex-1 ml-2"></div>
                         </div>
                         <ConceptCard 
                            concept={heroConcept} 
                            onGenerateImage={handleGenerateImage}
                            onGenerateAll={handleGenerateAllImages}
                            onAuditImage={handleAuditImage}
                            onUpdateCopy={handleUpdateCopy}
                            onSelectCopy={handleSelectCopy}
                            onChangeLayout={setSelectingLayoutForId}
                            onRemoveLayout={handleRemoveLayout}
                            onRegenerateStrategy={handleRegenerateConceptStrategy}
                            onToggleText={handleToggleText}
                            onUpdateConceptVisuals={handleUpdateConceptVisuals}
                            onGlobalResize={handleGlobalResize}
                            onForkConcept={handleForkConcept}
                            onAnalyzeVariantImage={handleAnalyzeVariantImage}
                            onUpscale={handleUpscale}
                            onRegenerateCopy={handleRegenerateCopy}
                         />
                         
                         {/* Visual connection to the matrix */}
                         <div className="flex flex-col items-center py-4 gap-2 opacity-40">
                             <div className="w-px h-8 bg-gradient-to-b from-indigo-500 to-transparent"></div>
                             <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">支持性转化图阵 (Conversion Matrix)</span>
                             <ChevronDown size={14} className="text-indigo-400 animate-bounce" />
                         </div>
                      </div>
                  )}

                  {/* --- SUPPORT IMAGES GRID --- */}
                  <div className="grid grid-cols-1 gap-8 pt-4">
                     {supportConcepts.map((c) => (
                        <ConceptCard 
                           key={c.id} 
                           concept={c} 
                           onGenerateImage={handleGenerateImage}
                           onGenerateAll={handleGenerateAllImages}
                           onAuditImage={handleAuditImage}
                           onUpdateCopy={handleUpdateCopy}
                           onSelectCopy={handleSelectCopy}
                           onChangeLayout={setSelectingLayoutForId}
                           onRemoveLayout={handleRemoveLayout}
                           onRegenerateStrategy={handleRegenerateConceptStrategy}
                           onToggleText={handleToggleText}
                           onUpdateConceptVisuals={handleUpdateConceptVisuals}
                           onGlobalResize={handleGlobalResize}
                           onForkConcept={handleForkConcept}
                           onAnalyzeVariantImage={handleAnalyzeVariantImage}
                           onUpscale={handleUpscale}
                           onRegenerateCopy={handleRegenerateCopy}
                        />
                     ))}
                  </div>
               </div>
           )}
           
           <div className="mt-8 rounded-3xl glass-panel p-6 lg:p-8 shadow-2xl transition-all duration-500 ease-spring hover:-translate-y-1 hover:shadow-2xl hover:border-white/10">
               <APlusDesigner 
                 ref={aplusRef} 
                 product={{...info, ...visuals}} 
                 heroConcept={heroConcept} 
                 onStateChange={setAplusState}
               />
           </div>

            {/* Strategy Summary Modal */}
            {showManifestoModal && strategyManifesto && (
                <StrategicManifestoModal manifesto={strategyManifesto} product={{...info, ...visuals}} onClose={() => setShowManifestoModal(false)} />
            )}
            
            {showAssetPicker && (<div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 backdrop-blur-md animate-in fade-in" onClick={() => setShowAssetPicker(false)}><div className="w-full max-w-5xl h-[75vh] m-6 bg-slate-900 rounded-2xl shadow-2xl overflow-hidden border border-white/10" onClick={e => e.stopPropagation()}><AssetLibrary assets={libraryAssets} onAddAsset={handleAddAsset} onDeleteAsset={handleDeleteAsset} onSelectAsset={handlePickAsset} className="h-full border-0 rounded-none" /><button onClick={() => setShowAssetPicker(false)} className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full hover:bg-rose-500 transition-colors"><X size={20} /></button></div></div>)}

            {linkingFeatureIndex !== null && (<div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in" onClick={() => setLinkingFeatureIndex(null)}><div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-2xl p-6 shadow-2xl m-4" onClick={e => e.stopPropagation()}><div className="flex justify-between items-center mb-4 pb-4 border-b border-white/10"><h3 className="text-sm font-bold text-white flex items-center gap-2"><LinkIcon size={16} className="text-indigo-400" /> 选择关联参考图</h3><button onClick={() => setLinkingFeatureIndex(null)}><X size={20} className="text-slate-500" /></button></div><div className="grid grid-cols-4 sm:grid-cols-5 gap-3 max-h-[60vh] overflow-y-auto custom-scrollbar">{visuals.referenceImages.map((img, i) => (<div key={img.id} onClick={() => handleLinkRefImage(i)} className="group relative aspect-square rounded-xl overflow-hidden border border-white/10 cursor-pointer hover:border-indigo-500 transition-all"><img src={img.url} className="w-full h-full object-cover" /><div className="absolute top-1 left-1 bg-black/60 px-1.5 py-0.5 rounded text-[10px] font-bold text-white backdrop-blur-md z-10 border border-white/10 font-mono">@Ref_Image_{i+1}</div></div>))}</div></div></div>)}

            {previewReferenceImageId && currentPreviewRefImage && (<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-xl animate-in fade-in" onClick={() => setPreviewReferenceImageId(null)}><div className="relative w-full max-w-6xl h-full p-6 flex flex-col md:flex-row gap-6" onClick={e => e.stopPropagation()}><div className="flex-1 relative flex items-center justify-center bg-black/20 rounded-2xl border border-white/5 overflow-hidden group"><img src={currentPreviewRefImage.url} className="max-w-full max-h-full object-contain" /><button onClick={handlePrevRefImage} className="absolute left-4 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white"><ChevronLeft size={24} /></button><button onClick={handleNextRefImage} className="absolute right-4 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white"><ChevronRight size={24} /></button><button onClick={() => setPreviewReferenceImageId(null)} className="absolute top-4 right-4 p-2 bg-black/60 hover:bg-rose-500 text-white rounded-full"><X size={20} /></button></div><div className="w-full md:w-80 bg-slate-900/90 backdrop-blur-xl border border-white/10 rounded-2xl p-6 flex flex-col shadow-2xl h-fit"><h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2"><Tag size={16} className="text-indigo-400" /> 视觉标签</h3><div className="space-y-2 mb-6">{STRUCTURAL_TAGS.map(tag => { const isActive = (currentPreviewRefImage.description || '').includes(tag.value); return (<button key={tag.value} onClick={() => handleToggleTag(tag.value)} className={`w-full flex items-center justify-between p-3 rounded-xl border text-xs font-bold transition-all ${isActive ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg' : 'bg-slate-950/50 border-white/5 text-slate-400 hover:bg-white/5 hover:text-white'}`}><span>{tag.label}</span>{isActive && <Check size={14} />}</button>); })}</div><div className="mt-auto pt-4 border-t border-white/10"><label className="text-[10px] font-bold text-slate-500 uppercase mb-2 block">手动备注</label><textarea value={currentPreviewRefImage.description || ''} onChange={(e) => handleUpdateReferenceDescription(currentPreviewRefImage.id, e.target.value)} className="w-full h-24 bg-black/30 border border-white/10 rounded-xl p-3 text-xs text-white outline-none focus:border-indigo-500 transition-colors resize-none" placeholder="输入额外描述..." /></div></div></div></div>)}

            {selectingLayoutForId && (<LayoutSelector onSelect={handleSelectLayout} onClose={() => setSelectingLayoutForId(null)} />)}
          </div>
        ) : (
           <div className="h-[calc(100vh-8rem)]">
              <AssetLibrary assets={libraryAssets} onAddAsset={handleAddAsset} onDeleteAsset={handleDeleteAsset} className="h-full" />
           </div>
        )}
      </main>

      {showEvidenceForIndex !== null && evidenceFeature && (
          <div 
            className="fixed inset-0 z-[150] flex items-center justify-center bg-black/90 backdrop-blur-2xl animate-in fade-in duration-300" 
            onClick={() => setShowEvidenceForIndex(null)}
          >
              <div 
                className="w-full max-w-2xl bg-[#0f172a] border border-white/10 rounded-[28px] shadow-[0_32px_64px_-12px_rgba(0,0,0,0.8)] overflow-hidden m-4 animate-in zoom-in-95 duration-300" 
                onClick={e => e.stopPropagation()}
              >
                  <div className="p-8 pb-4 flex justify-between items-center">
                      <div className="flex items-center gap-3">
                          <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-400">
                              <Search size={22} />
                          </div>
                          <h3 className="text-xl font-bold text-white tracking-tight">
                              数据来源与依据 (Evidence & Sources)
                          </h3>
                      </div>
                      <button 
                        onClick={() => setShowEvidenceForIndex(null)} 
                        className="p-2 hover:bg-white/10 rounded-full text-slate-500 hover:text-white transition-all"
                      >
                          <X size={24} />
                      </button>
                  </div>

                  <div className="p-8 pt-4 space-y-8 max-h-[75vh] overflow-y-auto custom-scrollbar">
                      <div className="bg-rose-500/5 border border-rose-500/20 rounded-[20px] p-6 relative">
                          <div className="flex items-center gap-2.5 mb-4">
                              <AlertTriangle size={18} className="text-rose-500" />
                              <h4 className="text-[12px] font-black text-rose-500 uppercase tracking-[0.1em]">
                                  市场痛点依据 (PAIN POINT EVIDENCE)
                              </h4>
                          </div>
                          <div className="space-y-4">
                              <p className="text-[14px] text-rose-100/90 leading-[1.8] font-medium opacity-90 whitespace-pre-wrap">
                                  {evidenceEN || "正在分析中..."}
                              </p>
                              {evidenceCN && (
                                  <div className="pt-4 border-t border-rose-500/10">
                                      <div className="text-[10px] font-black text-rose-300/80 uppercase tracking-[0.16em] mb-2">
                                          中文翻译
                                      </div>
                                      <p className="text-[13px] text-rose-100/70 leading-[1.8] font-medium opacity-90 whitespace-pre-wrap">
                                          {evidenceCN}
                                      </p>
                                  </div>
                              )}
                          </div>
                      </div>

                      <div className="space-y-4">
                          <h5 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em] px-1">
                              引用链接 (REFERENCE LINKS)
                          </h5>
                          <div className="space-y-3">
                              {evidenceFeature.sources && evidenceFeature.sources.length > 0 ? (
                                  evidenceFeature.sources.map((source, sIdx) => {
                                      const url = new URL(source.uri);
                                      return (
                                          <a 
                                              key={sIdx} 
                                              href={source.uri} 
                                              target="_blank" 
                                              rel="noopener noreferrer"
                                              className="flex items-center gap-5 p-5 bg-[#1e293b]/40 hover:bg-[#1e293b]/80 border border-white/5 rounded-2xl transition-all duration-300 group shadow-lg"
                                          >
                                              <div className="w-12 h-12 bg-indigo-500/10 rounded-xl flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform">
                                                  <ExtIcon size={20} />
                                              </div>
                                              <div className="flex-1 min-w-0">
                                                  <div className="text-[15px] font-bold text-white mb-0.5 truncate group-hover:text-indigo-300 transition-colors">
                                                      {source.title || url.hostname}
                                                  </div>
                                                  <div className="text-[11px] text-slate-500 truncate font-mono opacity-80">
                                                      {source.uri}
                                                  </div>
                                              </div>
                                          </a>
                                      );
                                  })
                              ) : (
                                  <div className="py-10 text-center text-slate-600 text-xs italic bg-white/[0.02] rounded-2xl border border-dashed border-white/5">
                                      暂无相关引用链接数据
                                  </div>
                              )}
                          </div>
                      </div>
                  </div>

                  <div className="h-4 bg-gradient-to-t from-black/20 to-transparent"></div>
              </div>
          </div>
      )}
      
      {showHistory && (<div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-md animate-in fade-in" onClick={() => setShowHistory(false)}><div className="w-full max-w-3xl max-h-[80vh] bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden m-4 flex flex-col" onClick={e => e.stopPropagation()}><div className="p-4 border-b border-white/10 bg-slate-950/50 flex justify-between items-center"><h3 className="text-sm font-bold text-white flex items-center gap-2"><History size={18} className="text-indigo-400" /> 历史项目记录</h3><button onClick={() => setShowHistory(false)}><X size={20} className="text-slate-500 hover:text-white" /></button></div><div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-3">{history.length > 0 ? (history.map(item => (<div key={item.id} onClick={() => loadHistoryItem(item)} className="p-4 bg-slate-950/50 hover:bg-indigo-900/20 border border-white/5 hover:border-indigo-500/30 rounded-xl cursor-pointer transition-all group flex items-center justify-between"><div className="flex items-center gap-4"><div className="w-10 h-10 rounded-lg bg-indigo-600/10 flex items-center justify-center text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-all"><Package size={20} /></div><div><h4 className="text-xs font-bold text-white truncate">{item.name}</h4><p className="text-[10px] text-slate-500 flex items-center gap-1.5 mt-0.5"><Clock size={10} /> {new Date(item.timestamp).toLocaleString()}</p></div></div><button onClick={(e) => deleteHistoryItem(item.id, e)} className="p-2 text-slate-600 hover:text-rose-500 rounded transition-colors"><Trash2 size={16} /></button></div>))) : (<div className="h-40 flex items-center justify-center text-slate-500 text-xs italic">暂无历史记录</div>)}</div></div></div>)}
    </div>
  );
};

const App = () => (<StoreProvider><MainContent /></StoreProvider>);

export default App;
