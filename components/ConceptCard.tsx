
import React, { useState, useRef, useEffect } from 'react';
import { ListingImageConcept, SmartLayoutData, CopyOption } from '../types';
import { Image as ImageIcon, Sparkles, Layout, Type, Target, Eye, X, RotateCw, Crown, ShieldCheck, Loader2, Check, Copy, RefreshCw, Download, Pencil, Save, Ban, ZoomIn, ZoomOut, List, Move, GripVertical, Settings2, Grid, AlignLeft, AlignCenter, AlignRight, ArrowUpLeft, ArrowUp, ArrowUpRight, ArrowDownLeft, ArrowDown, ArrowDownRight, Wand2, Globe, Diamond, Zap, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, CaseUpper, Minus, Plus as PlusIcon, Palette, ToggleLeft, ToggleRight, RefreshCcw, ArrowRight, GitFork, UploadCloud, Layers, ShieldAlert, Maximize, Link as LinkIcon, Star } from 'lucide-react';
import { LayoutPreview, COMMON_LAYOUTS } from './LayoutPreview';
import { useVisualSettings } from '../contexts';
import { TYPOGRAPHY_OPTIONS } from '../constants';
import { translateText, refinePromptWithInstruction } from '../services/geminiService';

interface ConceptCardProps {
  concept: ListingImageConcept;
  onGenerateImage: (id: string, isRetouch?: boolean) => void;
  onGenerateAll?: () => void;
  onAuditImage?: (id: string) => void;
  onUpdateCopy?: (id: string, optionIndex: number, field: 'headline' | 'subheadline' | 'bulletPoints', value: string | string[]) => void;
  onSelectCopy?: (id: string, optionIndex: number) => void;
  onChangeLayout?: (id: string) => void;
  onRemoveLayout?: (id: string) => void;
  onRegenerateStrategy?: (id: string) => void;
  onToggleText?: (id: string) => void;
  onUpdateConceptVisuals?: (id: string, updates: Partial<ListingImageConcept>) => void;
  onGlobalResize?: (width: number) => void;
  onForkConcept?: (id: string, variantDesc: string, variantImage?: string) => Promise<void>;
  onAnalyzeVariantImage?: (file: File) => Promise<string>;
}

const TYPE_LABELS: Record<string, { label: string, color: string }> = {
  MAIN: { label: '主图 (Hero)', color: 'text-indigo-300 border-indigo-500/30 bg-indigo-500/10' },
  LIFESTYLE: { label: '场景 (Lifestyle)', color: 'text-blue-300 border-blue-500/30 bg-blue-500/10' },
  INFOGRAPHIC: { label: '信息 (Info)', color: 'text-sky-300 border-sky-500/30 bg-sky-500/10' },
  COMPARISON: { label: '对比 (Compare)', color: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10' },
  CLOSEUP: { label: '特写 (Macro)', color: 'text-slate-300 border-slate-500/30 bg-slate-500/10' },
  SIZE_CHART: { label: '尺寸 (Size)', color: 'text-indigo-200 border-indigo-500/20 bg-indigo-900/20' },
  VARIATION: { label: '变体 (Variation)', color: 'text-fuchsia-300 border-fuchsia-500/30 bg-fuchsia-500/10' }
};

const wrapText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number) => {
    if (!text) return [];
    const lines: string[] = [];
    const paragraphs = text.split('\n'); 
    for (const paragraph of paragraphs) {
        if (!paragraph) {
            lines.push('');
            continue;
        }
        const words = paragraph.split(' ');
        let currentLine = '';
        for (let i = 0; i < words.length; i++) {
            const word = words[i];
            const testLine = currentLine ? (currentLine + ' ' + word) : word;
            const metrics = ctx.measureText(testLine);
            if (metrics.width > maxWidth) {
                if (currentLine) {
                    lines.push(currentLine);
                    currentLine = word;
                } else {
                    currentLine = word;
                }
                if (ctx.measureText(currentLine).width > maxWidth) {
                     const chars = currentLine.split('');
                     let charBuffer = '';
                     for (let k = 0; k < chars.length; k++) {
                         const char = chars[k];
                         const testCharLine = charBuffer + char;
                         if (ctx.measureText(testCharLine).width > maxWidth && charBuffer.length > 0) {
                             lines.push(charBuffer);
                             charBuffer = char;
                         } else {
                             charBuffer += char;
                         }
                     }
                     currentLine = charBuffer;
                }
            } else {
                currentLine = testLine;
            }
        }
        if (currentLine) lines.push(currentLine);
    }
    return lines;
};

const downloadComposedImage = async (
    imageUrl: string,
    copy: CopyOption,
    pos: { x: number, y: number },
    fontSettings: any,
    baseFontSize: number,
    subFontSize: number,
    baseColor: string,
    textAlign: 'left' | 'center' | 'right',
    textTransform: 'uppercase' | 'none',
    visualWidth: number,
    filename: string,
    smartLayout?: SmartLayoutData
) => {
    return new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = imageUrl;
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            ctx.drawImage(img, 0, 0);
            const scale = img.naturalWidth / visualWidth; 
            const fontSize = baseFontSize * scale;
            const subSize = subFontSize * scale;
            const paddingX = 4 * scale; 
            const paddingY = 4 * scale;
            const innerPaddingLeft = textAlign === 'left' ? 4 * scale : 0;
            const maxContainerWidth = canvas.width - (paddingX * 2);
            const headFont = `${fontSettings.headWeight} ${fontSize}px ${fontSettings.headFamily}`;
            const bodyFont = `400 ${subSize}px ${fontSettings.bodyFamily}`; 
            const headline = textTransform === 'uppercase' ? copy.headline.toUpperCase() : copy.headline;
            const subheadline = copy.subheadline;
            ctx.font = headFont;
            const headLines = wrapText(ctx, headline, maxContainerWidth);
            const headLineHeight = fontSize * 1.05; 
            const totalHeadHeight = headLines.length * headLineHeight;
            ctx.font = bodyFont;
            const subLines = wrapText(ctx, subheadline, maxContainerWidth);
            const subLineHeight = subSize * 1.2; 
            const totalSubHeight = subLines.length * subLineHeight;
            const gap = 4 * scale;
            ctx.font = headFont;
            const maxHeadW = Math.max(...headLines.map(l => ctx.measureText(l).width));
            ctx.font = bodyFont;
            const maxSubW = Math.max(...subLines.map(l => ctx.measureText(l).width));
            const contentWidth = Math.max(maxHeadW, maxSubW);
            const contentHeight = totalHeadHeight + gap + totalSubHeight;
            const boxWidth = contentWidth + (paddingX * 2) + innerPaddingLeft;
            const boxHeight = contentHeight + (paddingY * 2);
            let x = (pos.x / 100) * canvas.width;
            let y = (pos.y / 100) * canvas.height;
            if (textAlign === 'center') x -= boxWidth / 2;
            if (textAlign === 'right') x -= boxWidth;
            if (pos.y > 65) y -= boxHeight; 
            ctx.save();
            ctx.fillStyle = baseColor;
            ctx.textBaseline = 'top';
            let currentY = y + paddingY;
            ctx.font = headFont;
            headLines.forEach(line => {
                const lineWidth = ctx.measureText(line).width;
                let lineX = x + paddingX + innerPaddingLeft;
                if (textAlign === 'center') lineX = x + (boxWidth - lineWidth) / 2;
                else if (textAlign === 'right') lineX = x + boxWidth - paddingX - lineWidth;
                ctx.fillText(line, lineX, currentY);
                currentY += headLineHeight;
            });
            currentY += gap;
            ctx.font = bodyFont;
            ctx.globalAlpha = 0.95; 
            subLines.forEach(line => {
                const lineWidth = ctx.measureText(line).width;
                let lineX = x + paddingX + innerPaddingLeft;
                if (textAlign === 'center') lineX = x + (boxWidth - lineWidth) / 2;
                else if (textAlign === 'right') lineX = x + boxWidth - paddingX - lineWidth;
                ctx.fillText(line, lineX, currentY);
                currentY += subLineHeight;
            });
            ctx.restore();
            const dataUrl = canvas.toDataURL('image/png');
            const link = document.createElement('a');
            link.href = dataUrl;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            resolve();
        };
        img.onerror = () => reject(new Error("Image load failed"));
    });
};

interface SmartTextOverlayProps {
  data?: SmartLayoutData;
  copy: CopyOption;
  fontSettings: any;
  baseFontSize: number;
  subFontSize: number;
  baseColor: string;
  textTransform?: 'uppercase' | 'none';
  alignment?: 'left' | 'center' | 'right';
}

const SmartTextOverlay: React.FC<SmartTextOverlayProps> = ({ copy, fontSettings, baseFontSize, subFontSize, baseColor, textTransform = 'none', alignment = 'left' }) => {
  const headStyle: React.CSSProperties = { 
      fontFamily: fontSettings.headFamily, 
      fontWeight: fontSettings.headWeight, 
      color: baseColor,
      textTransform: textTransform as any,
      lineHeight: 1.05,
  };
  const bodyStyle: React.CSSProperties = { 
      fontFamily: fontSettings.bodyFamily, 
      color: baseColor, 
      opacity: 0.95,
      lineHeight: 1.2,
      fontWeight: 400
  };
  return (
    <div className={`relative transition-all duration-300 group/text flex flex-col ${alignment === 'right' ? 'items-end text-right' : alignment === 'center' ? 'items-center text-center' : 'items-start text-left'}`}>
        <div className={alignment === 'left' ? 'pl-1' : ''}>
            <div style={{...headStyle, fontSize: `${baseFontSize}px`}} className={`mb-1 whitespace-pre`}>
                {copy.headline}
            </div>
            <div style={{...bodyStyle, fontSize: `${subFontSize}px`}} className="tracking-wide whitespace-pre">
                {copy.subheadline}
            </div>
        </div>
    </div>
  );
};

export const ConceptCard: React.FC<ConceptCardProps> = ({ concept, onGenerateImage, onGenerateAll, onAuditImage, onUpdateCopy, onSelectCopy, onChangeLayout, onRemoveLayout, onRegenerateStrategy, onToggleText, onUpdateConceptVisuals, onGlobalResize, onForkConcept, onAnalyzeVariantImage }) => {
  const { visuals } = useVisualSettings();
  const [showPreview, setShowPreview] = useState(false);
  const [showAuditReport, setShowAuditReport] = useState(false);
  const [viewingBulletsForIndex, setViewingBulletsForIndex] = useState<number | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isEditingPrompt, setIsEditingPrompt] = useState(false);
  const [editedPrompt, setEditedPrompt] = useState(concept.visualDescription);
  const [editedPromptCN, setEditedPromptCN] = useState(concept.visualDescriptionCN || '');
  const [refineInstruction, setRefineInstruction] = useState('');
  const [isRefining, setIsRefining] = useState(false);
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const startPanRef = useRef({ x: 0, y: 0 });
  const [showForkDialog, setShowForkDialog] = useState(false);
  const [forkMode, setForkMode] = useState<'text' | 'image'>('image');
  const [variantInput, setVariantInput] = useState('');
  const [uploadedVariantImage, setUploadedVariantImage] = useState<string | null>(null);
  const [isAnalyzingVariant, setIsAnalyzingVariant] = useState(false);
  const [isDraggingVariant, setIsDraggingVariant] = useState(false);
  const variantFileInputRef = useRef<HTMLInputElement>(null);
  const smartPos = concept.smartLayout?.position;
  const [textPos, setTextPos] = useState(smartPos || concept.overlayPosition || { x: 6, y: 6 }); 
  const [isDraggingText, setIsDraggingText] = useState(false);
  const imageContainerRef = useRef<HTMLDivElement>(null);
  const textOverlayRef = useRef<HTMLDivElement>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [autoSyncCN, setAutoSyncCN] = useState(false);
  const [showColorPalette, setShowColorPalette] = useState(false);
  const colorPaletteRef = useRef<HTMLDivElement>(null);
  const [showPreviewColorPalette, setShowPreviewColorPalette] = useState(false);
  const previewColorPaletteRef = useRef<HTMLDivElement>(null);
  const previewImgRef = useRef<HTMLImageElement>(null);
  const [previewRenderedWidth, setPreviewRenderedWidth] = useState(0);

  useEffect(() => {
     if (concept.smartLayout?.position) setTextPos(concept.smartLayout.position);
     else if (concept.overlayPosition) setTextPos(concept.overlayPosition);
     else if (concept.textLayoutMode === 'auto') setTextPos({ x: 6, y: 6 }); 
  }, [concept.overlayPosition, concept.textLayoutMode, concept.smartLayout]);

  useEffect(() => {
    setEditedPrompt(concept.visualDescription);
    setEditedPromptCN(concept.visualDescriptionCN || '');
  }, [concept.visualDescription, concept.visualDescriptionCN]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (showColorPalette && colorPaletteRef.current && !colorPaletteRef.current.contains(event.target as Node)) setShowColorPalette(false);
        if (showPreviewColorPalette && previewColorPaletteRef.current && !previewColorPaletteRef.current.contains(event.target as Node)) setShowPreviewColorPalette(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showColorPalette, showPreviewColorPalette]);

  useEffect(() => {
      if (!isEditingPrompt || !editedPromptCN || !autoSyncCN) return;
      const timer = setTimeout(async () => {
          setIsTranslating(true);
          try {
              const translated = await translateText(editedPromptCN, 'en');
              setEditedPrompt(translated);
          } finally { setIsTranslating(false); }
      }, 1200); 
      return () => clearTimeout(timer);
  }, [editedPromptCN, autoSyncCN, isEditingPrompt]);

  useEffect(() => {
      if (showPreview && previewImgRef.current) {
          const updateWidth = () => { if (previewImgRef.current) setPreviewRenderedWidth(previewImgRef.current.clientWidth); };
          updateWidth();
          previewImgRef.current.addEventListener('load', updateWidth);
          window.addEventListener('resize', updateWidth);
          return () => {
              previewImgRef.current?.removeEventListener('load', updateWidth);
              window.addEventListener('resize', updateWidth);
          };
      }
  }, [showPreview, concept.generatedImageUrl]);

  const handleManualTranslate = async () => {
      if (!editedPromptCN) return;
      setIsTranslating(true);
      try {
          const translated = await translateText(editedPromptCN, 'en');
          setEditedPrompt(translated);
      } finally { setIsTranslating(false); }
  };

  const handleAiRefine = async () => {
      if (!refineInstruction.trim()) return;
      setIsRefining(true);
      try {
          const result = await refinePromptWithInstruction(editedPrompt, refineInstruction);
          setEditedPrompt(result.visualDescription);
          setEditedPromptCN(result.visualDescriptionCN);
          setRefineInstruction(''); 
      } catch (error) { console.error("Refinement failed", error); } finally { setIsRefining(false); }
  };

  const imageWidth = visuals.globalImageColumnWidth || 320; 
  const [isResizing, setIsResizing] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const isMain = concept.type === 'MAIN';
  const typeInfo = TYPE_LABELS[concept.type] || { label: concept.type, color: 'text-slate-400 border-slate-500/30 bg-slate-500/10' };
  const selectedLayout = concept.selectedLayoutId ? COMMON_LAYOUTS.find(l => l.id === concept.selectedLayoutId) : null;
  const shouldRenderText = visuals.includeText && !isMain && concept.includeText !== false && concept.generatedImageUrl && concept.copyOptions;
  const currentCopy = concept.copyOptions ? concept.copyOptions[concept.selectedCopyIndex || 0] : null;
  const currentFont = TYPOGRAPHY_OPTIONS.find(f => f.id === visuals.fontStyle) || TYPOGRAPHY_OPTIONS.find(f => f.id === 'amazon_standard')!;
  const overlayFontSize = concept.overlayFontSize || 16;
  const subOverlayFontSize = concept.subOverlayFontSize || 10; 
  const overlayColor = concept.smartLayout?.textColor || concept.overlayColor || '#ffffff';
  const isCustomLayout = concept.textLayoutMode === 'custom';
  const textAlign = (isCustomLayout && concept.textAlignment) ? concept.textAlignment : (concept.smartLayout?.alignment || concept.textAlignment || 'left');
  const textTransform = concept.overlayTextTransform || 'uppercase';
  const isBottomAnchored = textPos.y > 65;
  const previewFontScale = previewRenderedWidth > 0 && imageContainerRef.current ? previewRenderedWidth / imageContainerRef.current.clientWidth : 1;

  const getTargetDimensions = () => {
     if (visuals.targetDimension === 'custom') return { width: 2000, height: 2000 }; 
     const [w, h] = visuals.targetDimension.split('x').map(Number);
     return { width: w || 2000, height: h || 2000 };
  };
  const { width: targetWidth, height: targetHeight } = getTargetDimensions();
  const containerStyle = { aspectRatio: `${targetWidth} / ${targetHeight}` };

  const handleCopyPrompt = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const text = `[AI Image Prompt]:\n${concept.visualDescription || ''}\n\n[CN Translation]:\n${concept.visualDescriptionCN || 'N/A'}`;
      await navigator.clipboard.writeText(text);
      setCopiedPrompt(true); setTimeout(() => setCopiedPrompt(false), 2000);
    } catch (err) {}
  };

  const handleSavePrompt = () => {
      if (onUpdateConceptVisuals) onUpdateConceptVisuals(concept.id, { visualDescription: editedPrompt, visualDescriptionCN: editedPromptCN });
      setIsEditingPrompt(false);
  };

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!concept.generatedImageUrl) return;
    if (shouldRenderText && currentCopy && imageContainerRef.current) {
        setIsDownloading(true);
        try {
            await downloadComposedImage(concept.generatedImageUrl, currentCopy, textPos, currentFont, overlayFontSize, subOverlayFontSize, overlayColor, textAlign, textTransform, imageContainerRef.current.offsetWidth, `amzvisio_${concept.type}_${Date.now()}.png`, concept.smartLayout);
        } catch (err) {
            console.error("Composition download failed, falling back to raw image", err);
            const link = document.createElement('a');
            link.href = concept.generatedImageUrl;
            link.download = `amzvisio_${concept.type}_${Date.now()}.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } finally { setIsDownloading(false); }
    } else {
        const link = document.createElement('a');
        link.href = concept.generatedImageUrl;
        link.download = `amzvisio_${concept.type}_${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
  };

  const handleTextMouseDown = (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDraggingText(true);
      if (!isCustomLayout && onUpdateConceptVisuals) onUpdateConceptVisuals(concept.id, { textLayoutMode: 'custom' });
  };
  const handleSetAlignment = (x: number, y: number, align: 'left' | 'center' | 'right') => {
      if (onUpdateConceptVisuals) onUpdateConceptVisuals(concept.id, { textLayoutMode: 'custom', overlayPosition: { x, y }, textAlignment: align });
  };
  const handleNudge = (dx: number, dy: number) => {
      let newX = Math.max(0, Math.min(100, textPos.x + dx));
      let newY = Math.max(0, Math.min(100, textPos.y + dy));
      setTextPos({ x: newX, y: newY });
      if (onUpdateConceptVisuals) onUpdateConceptVisuals(concept.id, { textLayoutMode: 'custom', overlayPosition: { x: newX, y: newY } });
  };
  const handleStyleUpdate = (updates: Partial<ListingImageConcept>) => { if (onUpdateConceptVisuals) onUpdateConceptVisuals(concept.id, updates); };

  useEffect(() => {
      const handleMouseMove = (e: MouseEvent) => {
          if (isDraggingText && imageContainerRef.current) {
              const rect = imageContainerRef.current.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * 100;
              const y = ((e.clientY - rect.top) / rect.height) * 100;
              const constrainedX = Math.max(0, Math.min(90, x));
              const constrainedY = Math.max(0, Math.min(90, y));
              setTextPos({ x: constrainedX, y: constrainedY });
          }
      };
      const handleMouseUp = () => {
          if (isDraggingText) {
              setIsDraggingText(false);
              if (onUpdateConceptVisuals) onUpdateConceptVisuals(concept.id, { overlayPosition: textPos });
          }
      };
      if (isDraggingText) {
          window.addEventListener('mousemove', handleMouseMove);
          window.addEventListener('mouseup', handleMouseUp);
      }
      return () => {
          window.removeEventListener('mousemove', handleMouseMove);
          window.removeEventListener('mouseup', handleMouseUp);
      };
  }, [isDraggingText, concept.id, onUpdateConceptVisuals, textPos]);

  const handlePreviewMouseDown = (e: React.MouseEvent) => {
    if (e.button === 1) { 
      e.preventDefault(); e.stopPropagation(); setIsPanning(true);
      startPanRef.current = { x: e.clientX, y: e.clientY };
    }
  };
  const handlePreviewMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      e.preventDefault(); e.stopPropagation();
      const dx = e.clientX - startPanRef.current.x;
      const dy = e.clientY - startPanRef.current.y;
      setPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
      startPanRef.current = { x: e.clientX, y: e.clientY };
    }
  };
  const handlePreviewMouseUp = () => setIsPanning(false);
  const handleWheel = (e: React.WheelEvent) => { e.stopPropagation(); const delta = -e.deltaY * 0.001; setZoomLevel(prev => Math.min(Math.max(0.5, prev + delta), 4)); };
  
  useEffect(() => {
    const handleResizeMove = (e: MouseEvent) => {
        if (isResizing && cardRef.current && onGlobalResize) {
            const cardRect = cardRef.current.getBoundingClientRect();
            const newWidth = Math.min(Math.max(250, e.clientX - cardRect.left), 800); 
            onGlobalResize(newWidth);
        }
    };
    const handleResizeUp = () => setIsResizing(false);
    if (isResizing) {
        window.addEventListener('mousemove', handleResizeMove);
        window.addEventListener('mouseup', handleResizeUp);
        document.body.style.cursor = 'col-resize';
    } else document.body.style.cursor = 'default';
    return () => {
        window.removeEventListener('mousemove', handleResizeMove);
        window.removeEventListener('mouseup', handleResizeUp);
        document.body.style.cursor = 'default';
    };
  }, [isResizing, onGlobalResize]);

  const processVariantFile = async (file: File) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = async () => {
          const base64 = reader.result as string;
          setUploadedVariantImage(base64);
          if (onAnalyzeVariantImage) {
              setIsAnalyzingVariant(true);
              try { const desc = await onAnalyzeVariantImage(file); setVariantInput(desc); } finally { setIsAnalyzingVariant(false); }
          }
      };
      reader.readAsDataURL(file);
  };
  const handleVariantImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if (file) processVariantFile(file); };
  const handleVariantDrop = (e: React.DragEvent) => { e.preventDefault(); setIsDraggingVariant(false); const file = e.dataTransfer.files?.[0]; if (file) processVariantFile(file); };

  useEffect(() => {
      const handlePaste = (e: ClipboardEvent) => {
          if (!showForkDialog || forkMode !== 'image') return;
          const items = e.clipboardData?.items;
          if (!items) return;
          for (let i = 0; i < items.length; i++) {
              if (items[i].type.indexOf('image') !== -1) {
                  const file = items[i].getAsFile();
                  if (file) { processVariantFile(file); e.preventDefault(); break; }
              }
          }
      };
      if (showForkDialog) window.addEventListener('paste', handlePaste);
      return () => window.removeEventListener('paste', handlePaste);
  }, [showForkDialog, forkMode, onAnalyzeVariantImage]);

  const handleForkSubmit = () => {
      if (onForkConcept) {
          onForkConcept(concept.id, variantInput, uploadedVariantImage || undefined);
          setShowForkDialog(false); setVariantInput(''); setUploadedVariantImage(null);
      }
  };

  const getTransform = () => {
      let transforms = [];
      if (textAlign === 'center') transforms.push('translateX(-50%)');
      if (textAlign === 'right') transforms.push('translateX(-100%)');
      if (isBottomAnchored && !isDraggingText) transforms.push('translateY(-100%)'); 
      return transforms.length > 0 ? transforms.join(' ') : 'none';
  };

  const cardBorderClass = !!concept.variantId ? 'border-fuchsia-500/30 hover:border-fuchsia-500/50 bg-fuchsia-950/20' : isMain ? 'bg-gradient-to-r from-indigo-950/40 to-slate-900/80 border-indigo-500/40 shadow-indigo-500/5' : 'bg-slate-900/40 border-white/5 hover:border-white/10';
  const headerBgClass = !!concept.variantId ? 'bg-fuchsia-900/20 border-fuchsia-500/20' : isMain ? 'bg-indigo-500/10 border-indigo-500/20' : 'bg-white/[0.02] border-white/5';

  return (
    <>
      <div ref={cardRef} className={`relative overflow-hidden rounded-3xl flex flex-col md:flex-row group transition-all duration-500 ease-spring hover:-translate-y-1 hover:shadow-2xl border backdrop-blur-xl ${cardBorderClass}`}>
        {isMain && !concept.variantId && <div className="absolute top-0 right-0 p-4 z-10 opacity-30 pointer-events-none overflow-hidden"><Crown size={120} className="text-indigo-400 rotate-12 translate-x-8 -translate-y-8" /></div>}
        {!!concept.variantId && <div className="absolute top-0 right-0 p-4 z-10 opacity-30 pointer-events-none"><Layers size={100} className="text-fuchsia-400 rotate-12" /></div>}
        <div className={`shrink-0 relative min-h-[260px] md:min-h-0 flex items-center justify-center border-b md:border-b-0 md:border-r ${!!concept.variantId ? 'bg-fuchsia-900/10 border-fuchsia-500/10' : (isMain ? 'bg-black/40 border-indigo-500/20' : 'bg-black/20 border-white/5')} p-6`} style={{ width: window.innerWidth >= 768 ? `${imageWidth}px` : '100%' }}>
          {concept.order === 1 && isMain && <div className="absolute top-4 left-4 z-30 flex items-center gap-1.5 px-3 py-1 bg-indigo-600 rounded-full shadow-lg border border-indigo-400/50 animate-in slide-in-from-left-4 duration-500"><Crown size={12} className="text-white fill-white" /><span className="text-[10px] font-black text-white uppercase tracking-widest">Listing Hero</span></div>}
          {isMain && (
             <div className="absolute top-4 right-4 z-30 flex items-center gap-1.5 px-2 py-1 bg-emerald-500 text-white rounded-md shadow-lg border border-emerald-400/50 group/isolation cursor-help">
                <ShieldAlert size={10} className="fill-white" />
                <span className="text-[8px] font-black uppercase tracking-widest">合规隔离模式</span>
                <div className="absolute bottom-full right-0 mb-2 w-48 p-2 bg-slate-900 text-slate-300 text-[9px] rounded-lg border border-white/10 shadow-2xl opacity-0 group-hover/isolation:opacity-100 transition-opacity pointer-events-none leading-relaxed">
                   主图遵循亚马逊合规标准：已自动剥离品牌DNA与受众背景，仅基于产品物理特征生成。
                </div>
             </div>
          )}
          {!concept.generatedImageUrl && !concept.isGeneratingImage && <button onClick={(e) => { e.stopPropagation(); if (isMain && onGenerateAll) onGenerateAll(); else onGenerateImage(concept.id); }} className={`absolute bottom-3 right-3 z-30 p-2 rounded-xl backdrop-blur-md border transition-all shadow-lg active:scale-95 group/quick-gen ${!!concept.variantId ? 'bg-fuchsia-600/80 text-white border-fuchsia-500/30 hover:bg-fuchsia-500' : isMain ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white border-indigo-500/30 hover:shadow-indigo-900/30' : 'bg-white/5 hover:bg-indigo-600 text-slate-400 hover:text-white border-white/10'}`}><Zap size={18} className={`transition-all ${isMain || !!concept.variantId ? 'fill-white animate-pulse' : 'group-hover/quick-gen:fill-white/20'}`} /></button>}
          {concept.generatedImageUrl ? (
            <div ref={imageContainerRef} className="relative w-full flex items-center justify-center group/image overflow-hidden bg-black/50 rounded-lg shadow-inner" style={containerStyle}>
              <img src={concept.generatedImageUrl} onLoad={() => setIsImageLoaded(true)} className={`w-full h-full object-contain transition-all duration-700 ${concept.isGeneratingImage ? 'blur-sm opacity-50' : isImageLoaded ? 'opacity-100 blur-0' : 'opacity-0 blur-xl'}`} crossOrigin="anonymous" />
              {shouldRenderText && currentCopy && (
                  <div ref={textOverlayRef} className={`absolute z-50 cursor-move transition-all duration-200 rounded p-1 ${isDraggingText ? 'opacity-80 ring-2 ring-indigo-500 bg-indigo-500/10' : 'opacity-100'}`} style={{ left: `${textPos.x}%`, top: `${textPos.y}%`, maxWidth: '100%', whiteSpace: 'pre', textAlign: textAlign, transform: getTransform() }} onMouseDown={handleTextMouseDown}>
                      <SmartTextOverlay copy={currentCopy} fontSettings={currentFont} baseFontSize={overlayFontSize} subFontSize={subOverlayFontSize} baseColor={overlayColor} textTransform={textTransform} alignment={textAlign} />
                  </div>
              )}
              {concept.isGeneratingImage && <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm rounded-lg"><Loader2 size={32} className="text-indigo-400 animate-spin mb-2" /><span className="text-xs font-bold text-white tracking-wide">{concept.isRetouching ? 'High-End Retouching...' : 'Rendering...'}</span></div>}
              {!concept.isGeneratingImage && <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/image:opacity-100 transition-all flex items-center justify-center gap-2 backdrop-blur-sm z-40"><button onClick={() => { setShowPreview(true); setZoomLevel(1); setPan({x:0,y:0}); }} className="bg-white/10 hover:bg-white/20 text-white p-2.5 rounded-full backdrop-blur-md transition-transform hover:scale-110 active:scale-95"><Eye size={18} /></button><button onClick={() => onGenerateImage(concept.id)} className="bg-white/10 hover:bg-indigo-500 text-white p-2.5 rounded-full backdrop-blur-md transition-transform hover:scale-110 active:scale-95"><RotateCw size={18} /></button>{(isMain || !!concept.variantId) && <button onClick={() => onGenerateImage(concept.id, true)} className="bg-white/10 hover:bg-indigo-500 text-white p-2.5 rounded-full backdrop-blur-md transition-transform hover:scale-110 active:scale-95"><Diamond size={18} /></button>}<button onClick={handleDownload} disabled={isDownloading} className="bg-white/10 hover:bg-blue-600 text-white p-2.5 rounded-full backdrop-blur-md transition-transform hover:scale-110 active:scale-95 disabled:opacity-50 disabled:cursor-wait">{isDownloading ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}</button>{onAuditImage && <button onClick={() => { onAuditImage(concept.id); setShowAuditReport(true); }} className={`p-2.5 rounded-full backdrop-blur-md transition-transform hover:scale-110 active:scale-95 ${concept.auditScore ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 hover:bg-indigo-500 text-white'}`}>{concept.isAuditing ? <Loader2 size={18} className="animate-spin" /> : <ShieldCheck size={18} />}</button>}</div>}
            </div>
          ) : (
            <div className="flex flex-col items-center p-4 text-center z-10">{concept.isGeneratingImage ? <div className="flex flex-col items-center gap-3"><Loader2 size={32} className="text-indigo-500 animate-spin" /><p className="text-xs text-indigo-300 font-bold uppercase tracking-wider animate-pulse">{concept.isRetouching ? 'High-End Retouching...' : 'Generating...'}</p></div> : <><div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 shadow-lg ${!!concept.variantId ? 'bg-fuchsia-500/10 text-fuchsia-500' : isMain ? 'bg-indigo-500/10 text-indigo-500' : 'bg-white/5 text-slate-500'}`}><ImageIcon size={24} /></div><div className="flex flex-col gap-2"><button onClick={() => onGenerateImage(concept.id)} className={`group/btn flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold transition-all shadow-lg ease-spring hover:-translate-y-1 hover:shadow-xl active:scale-95 ${!!concept.variantId ? 'bg-fuchsia-600 text-white shadow-fuchsia-900/30' : 'bg-indigo-600 text-white shadow-indigo-900/30'}`}><Sparkles size={14} /> {!!concept.variantId ? '生成变体图片' : '生成图片'}</button>{(isMain || !!concept.variantId) && <button onClick={() => onGenerateImage(concept.id, true)} className="group/btn flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold transition-all shadow-lg ease-spring hover:-translate-y-1 hover:shadow-xl active:scale-95 bg-slate-800 text-indigo-200 border border-indigo-500/30 hover:bg-indigo-500/20"><Diamond size={14} /> AI 精修生成 (High-End)</button>}</div></>}</div>
          )}
          {(isMain || !!concept.variantId) && <div className="absolute -right-2 top-0 bottom-0 w-6 bg-transparent cursor-col-resize z-50 flex items-center justify-center group/resize hidden md:flex" onMouseDown={(e) => { e.preventDefault(); setIsResizing(true); }}><div className="h-10 w-1 bg-slate-600/30 group-hover/resize:bg-indigo-500 group-hover/resize:h-full group-hover/resize:shadow-[0_0_10px_rgba(99,102,241,0.5)] rounded-full transition-all duration-300" /></div>}
        </div>
        <div className="flex-1 flex flex-col min-w-0">
          <div className={`px-6 py-4 border-b flex items-center gap-3 ${headerBgClass}`}><span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${!!concept.variantId ? 'bg-fuchsia-600 text-white' : isMain ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-300'}`}>{concept.order}</span><span className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider border ${typeInfo.color}`}>{typeInfo.label}</span>{!!concept.variantId && <span className="px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider border border-fuchsia-500/50 bg-fuchsia-500/20 text-fuchsia-200 flex items-center gap-1"><Layers size={10}/> Variant</span>}<h3 className={`font-bold text-sm truncate flex-1 ${!!concept.variantId ? 'text-fuchsia-100' : isMain ? 'text-indigo-100' : 'text-white'}`}>{concept.title}</h3>{!concept.variantId && onForkConcept && <button onClick={() => setShowForkDialog(true)} disabled={concept.isForking} className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600/10 hover:bg-indigo-600/20 rounded-lg text-indigo-300 hover:text-indigo-200 transition-all active:scale-95 text-[10px] font-bold border border-indigo-500/20 ease-spring hover:-translate-y-0.5">{concept.isForking ? <Loader2 size={12} className="animate-spin" /> : <GitFork size={12} />}变体裂变</button>}{!concept.variantId && onRegenerateStrategy && <button onClick={() => onRegenerateStrategy(concept.id)} disabled={concept.isRegeneratingStrategy} className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-all active:scale-95 text-[10px] font-bold border border-white/5 ease-spring hover:-translate-y-0.5">{concept.isRegeneratingStrategy ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />} {concept.isRegeneratingStrategy ? 'Thinking...' : '重写方案'}</button>}</div>
          <div className="flex-1 p-6 grid grid-cols-1 sm:grid-cols-2 gap-6 relative">
             <div className={`sm:col-span-2 relative pl-4 border-l-2 ${!!concept.variantId ? 'border-fuchsia-500/50' : isMain ? 'border-indigo-500/50' : 'border-indigo-500/30'}`}>
                {/* 增加关联卖点溯源展示 - 主图和副图区分样式 */}
                {concept.sourceFeature && (
                  <div className="flex items-center gap-2 mb-3">
                    {isMain ? (
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[9px] font-black uppercase tracking-widest">
                         <Star size={10} className="fill-indigo-400" /> 核心视觉价值 (Core USP)
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-500 text-[9px] font-black uppercase tracking-widest">
                         <LinkIcon size={10} /> 营销卖点映射
                      </div>
                    )}
                    <span className="text-[10px] text-slate-500 font-medium truncate italic max-w-xs">{concept.sourceFeature}</span>
                  </div>
                )}
                <h5 className={`text-[10px] font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5 ${!!concept.variantId ? 'text-fuchsia-300' : isMain ? 'text-indigo-300' : 'text-indigo-400'}`}><Target size={12} /> {isMain ? '核心展示目标' : '视觉转化逻辑'}</h5>
                <p className="text-slate-300 text-sm leading-relaxed font-medium">{concept.sellingPointFocus}</p>
             </div>
             <div className="bg-black/20 rounded-xl p-4 border border-white/5 hover:border-white/10 transition-colors">
               <div className="flex items-center justify-between mb-3"><h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5"><Layout size={12} /> 布局建议 (Layout)</h5>{onChangeLayout && <button onClick={() => onChangeLayout(concept.id)} className="text-[9px] bg-white/5 hover:bg-indigo-600 text-slate-400 hover:text-white px-2 py-1 rounded transition-all active:scale-95">Change</button>}</div>
               {selectedLayout ? (
                  <div className="group/layout flex items-center justify-between bg-slate-900/50 rounded-lg p-2 border border-white/5 cursor-pointer hover:border-indigo-500/30 transition-all ease-spring hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99]" onClick={() => onChangeLayout && onChangeLayout(concept.id)}>
                     <div className="flex items-center gap-3 overflow-hidden"><div className="w-10 h-10 shrink-0"><LayoutPreview layout={selectedLayout} className="w-full h-full rounded" /></div><div className="min-w-0"><div className="text-[10px] font-bold text-indigo-300 truncate">{selectedLayout.name}</div><div className="text-[9px] text-slate-500 truncate">{selectedLayout.type}</div></div></div>
                     {onRemoveLayout && <button onClick={(e) => { e.stopPropagation(); onRemoveLayout(concept.id); }} className="shrink-0 p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors ml-2"><X size={14} /></button>}
                  </div>
               ) : <p className="text-slate-400 text-xs leading-relaxed line-clamp-3 italic">{concept.layoutAdvice}</p>}
             </div>
             {!isMain && (
                <div className={`bg-black/20 rounded-xl p-4 border transition-colors ${!visuals.includeText ? 'opacity-50 grayscale border-white/5' : 'border-white/5 hover:border-indigo-500/30'}`}>
                  <div className="flex items-center justify-between mb-3">
                    <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5"><Type size={12} /> 推荐文案 (Copy Angles)</h5>
                  </div>
                  {concept.copyOptions?.length ? (
                    <div className={`space-y-2 ${(!visuals.includeText || concept.includeText === false) ? 'pointer-events-none' : ''}`}>
                       {concept.copyOptions.map((opt, idx) => {
                          const isSel = (concept.selectedCopyIndex || 0) === idx;
                          return (
                            <div key={idx} onClick={() => onSelectCopy?.(concept.id, idx)} className={`group relative p-3 rounded-xl border cursor-pointer transition-all ease-spring hover:-translate-y-0.5 active:scale-[0.99] ${isSel ? 'bg-indigo-900/20 border-indigo-500/40 shadow-sm' : 'bg-transparent border-white/5 hover:bg-white/5'}`}>
                               <div className="flex items-start gap-3">
                                  <div className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${isSel ? 'border-indigo-400 bg-indigo-500 text-white' : 'border-slate-600 group-hover:border-slate-400'}`}>{isSel && <Check size={10} />}</div>
                                  <div className="flex-1 min-w-0">
                                      <div className="flex items-center justify-between mb-1.5"><span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md ${isSel ? 'bg-indigo-500 text-white' : 'bg-white/5 text-slate-500'}`}>{opt.label}</span><button onClick={(e) => { e.stopPropagation(); setViewingBulletsForIndex(idx); }} className={`p-1 rounded hover:bg-emerald-600 hover:text-white transition-colors ${isSel ? 'text-indigo-400' : 'text-slate-600'}`}><List size={12} /></button></div>
                                      <div className="flex flex-col gap-3">
                                          <div className="flex-1">{isSel ? <div className="space-y-1.5"><textarea value={opt.headline} onChange={(e) => onUpdateCopy?.(concept.id, idx, 'headline', e.target.value)} className="w-full bg-black/30 text-xs font-bold text-indigo-100 border border-indigo-500/30 rounded-lg px-2 py-1.5 focus:border-indigo-400 outline-none transition-colors resize-none h-12 leading-tight" /><textarea value={opt.subheadline} onChange={(e) => onUpdateCopy?.(concept.id, idx, 'subheadline', e.target.value)} className="w-full bg-black/30 text-[10px] text-slate-300 border border-indigo-500/20 rounded-lg px-2 py-1.5 focus:border-indigo-400 outline-none resize-none h-12 leading-tight transition-colors" /></div> : <><div className="text-xs font-bold leading-tight mb-0.5 text-slate-300 whitespace-pre-wrap">{opt.headline}</div><div className="text-[10px] text-slate-500 truncate">{opt.subheadline}</div></>}</div>
                                          {(opt.headlineCN || opt.subheadlineCN) && <div className="opacity-40 border-t border-white/5 pt-2"><div className="text-[9px] text-slate-400 leading-tight mb-0.5 italic">{opt.headlineCN}</div><div className="text-[8px] text-slate-500 leading-tight">{opt.subheadlineCN}</div></div>}
                                      </div>
                                  </div>
                                </div>
                            </div>
                          );
                       })}
                    </div>
                  ) : <p className="text-emerald-400/80 text-xs italic">"{concept.textOverlay}"</p>}
                </div>
             )}
             {showAuditReport && (
                <div className="absolute inset-0 z-20 bg-slate-900/95 backdrop-blur-md p-6 animate-in fade-in flex flex-col rounded-br-3xl">
                   <div className="flex justify-between items-center mb-4"><h4 className="text-sm font-bold text-white flex gap-2 items-center"><ShieldCheck className="text-emerald-400" size={16}/> Audit Report</h4><h3 className="text-sm font-bold text-white flex items-center gap-2"><Maximize size={16} className="text-indigo-400" /> 排版编辑器已移除，请点击图片预览（眼睛）图标进入全屏编辑。</h3><button onClick={() => setShowAuditReport(false)}><X className="text-slate-500 hover:text-white" size={16} /></button></div>
                   {concept.isAuditing ? <div className="flex-1 flex flex-col items-center justify-center gap-3"><Loader2 size={32} className="text-indigo-500 animate-spin"/><span className="text-xs text-slate-400 animate-pulse">Auditing Visuals...</span></div> : (
                      <div className="space-y-4 overflow-y-auto custom-scrollbar"><div className="flex items-center gap-4 p-4 bg-white/5 rounded-xl border border-white/5"><div className={`text-3xl font-bold ${ (concept.auditScore || 0) >= 8 ? 'text-emerald-400' : (concept.auditScore || 0) >= 6 ? 'text-amber-400' : 'text-rose-400' }`}>{concept.auditScore}</div><div className="flex-1"><div className="h-2 bg-black/50 rounded-full overflow-hidden"><div className={`h-full ${ (concept.auditScore || 0) >= 8 ? 'bg-emerald-500' : (concept.auditScore || 0) >= 6 ? 'bg-amber-500' : 'bg-rose-500' }`} style={{width: `${(concept.auditScore||0)*10}%`}}></div></div></div></div><div className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">{concept.auditFeedback}</div></div>
                   )}
                </div>
             )}
          </div>
          <div className={`px-6 py-4 border-t flex items-center justify-between gap-4 ${!!concept.variantId ? 'bg-fuchsia-950/20 border-fuchsia-500/10' : 'bg-white/[0.02] border-white/5'}`}>
             <div className="flex items-center gap-2 overflow-hidden cursor-pointer group/prompt flex-1" onClick={() => setIsEditingPrompt(true)}><ImageIcon size={14} className={`shrink-0 transition-colors ${!!concept.variantId ? 'text-fuchsia-400' : 'text-slate-600 group-hover/prompt:text-indigo-400'}`} /><div className="flex-1 min-w-0"><p className={`text-[10px] truncate font-mono transition-colors ${!!concept.variantId ? 'text-fuchsia-200/80' : 'text-slate-500 group-hover/prompt:text-indigo-300'}`}>{concept.visualDescription}</p>{concept.visualDescriptionCN && <p className={`text-[9px] truncate transition-colors ${!!concept.variantId ? 'text-fuchsia-300/50' : 'text-slate-600 group-hover/prompt:text-slate-500'}`}>{concept.visualDescriptionCN}</p>}</div><Pencil size={12} className="opacity-0 group-hover/prompt:opacity-100 text-slate-500 transition-opacity" /></div>
             <button onClick={handleCopyPrompt} className={`shrink-0 px-3 py-1.5 rounded-lg border text-[10px] font-bold transition-all flex items-center gap-1.5 active:scale-95 ${copiedPrompt ? 'bg-emerald-900/30 border-emerald-500/50 text-emerald-400' : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-400 hover:text-white'}`}>{copiedPrompt ? <Check size={12} /> : <Copy size={12} />} {copiedPrompt ? 'COPIED' : 'PROMPT'}</button>
          </div>
        </div>
      </div>
      {showPreview && concept.generatedImageUrl && (
        <div className="fixed inset-0 z-[100] flex flex-col bg-[#05070A]/98 backdrop-blur-3xl animate-in fade-in overflow-hidden" onClick={() => setShowPreview(false)}>
          
          {/* Header Controls */}
          <div className="h-16 px-6 border-b border-white/5 flex items-center justify-between shrink-0 bg-slate-950/40 relative z-20">
             <div className="flex items-center gap-4">
                <div className="p-2 bg-indigo-500/20 rounded-lg text-indigo-400"><Layers size={20} /></div>
                <div><h3 className="text-sm font-bold text-white uppercase tracking-widest">{concept.title}</h3><p className="text-[10px] text-slate-500">Typography & Positioning Lab</p></div>
             </div>
             <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 px-4 py-1.5 bg-black/40 rounded-full border border-white/10 text-white shadow-inner"><span className="text-[10px] font-bold text-slate-500 uppercase">Zoom</span><span className="text-xs font-mono font-bold text-indigo-400">{Math.round(zoomLevel * 100)}%</span></div>
                <div className="h-6 w-px bg-white/10"></div>
                <button className="text-white/50 hover:text-white p-2.5 bg-white/5 hover:bg-blue-600 rounded-xl transition-all active:scale-95 border border-white/10" onClick={handleDownload} title="Download Composed Image"><Download size={20} /></button>
                <button className="text-white/50 hover:text-white p-2.5 bg-white/5 hover:bg-rose-600 rounded-xl transition-all active:scale-95 border border-white/10" onClick={() => setShowPreview(false)}><X size={20} /></button>
             </div>
          </div>

          {/* Main Workspace (Image Area) */}
          <div className="flex-1 relative overflow-hidden flex items-center justify-center p-12 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-900 via-[#05070A] to-[#05070A]" onWheel={handleWheel} onMouseDown={handlePreviewMouseDown} onMouseMove={handlePreviewMouseMove} onMouseUp={handlePreviewMouseUp} onMouseLeave={handlePreviewMouseUp}>
            <div className="relative shadow-[0_48px_128px_-24px_rgba(0,0,0,0.8)] rounded-xl border border-white/5 overflow-hidden" onClick={e => e.stopPropagation()} style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoomLevel})`, transition: isPanning ? 'none' : 'transform 0.1s ease-out', cursor: isPanning ? 'grabbing' : (zoomLevel > 1 ? 'grab' : 'default') }}>
                <div className="relative inline-block bg-black">
                    <img ref={previewImgRef} src={concept.generatedImageUrl} className="max-w-[80vw] max-h-[70vh] object-contain pointer-events-none select-none" draggable={false} />
                    {shouldRenderText && currentCopy && (
                        <div className="absolute z-50 pointer-events-none" style={{ left: `${textPos.x}%`, top: `${textPos.y}%`, padding: `${3 * previewFontScale}px`, maxWidth: '100%', whiteSpace: 'pre', textAlign: textAlign, transform: getTransform() }}>
                            <SmartTextOverlay copy={currentCopy} fontSettings={currentFont} baseFontSize={overlayFontSize * previewFontScale} subFontSize={subOverlayFontSize * previewFontScale} baseColor={overlayColor} textTransform={textTransform} alignment={textAlign} />
                        </div>
                    )}
                </div>
            </div>
            {/* Middle Click Hint */}
            <div className="absolute bottom-6 right-6 opacity-30 text-[9px] font-mono uppercase tracking-[0.2em] pointer-events-none">Mouse Middle-Click Drag to Pan • Scroll to Zoom</div>
          </div>
          
          {/* Controls Footer Panel (Non-Overlapping) */}
          <div className="h-auto bg-slate-900/60 backdrop-blur-2xl border-t border-white/10 shrink-0 relative z-20 shadow-[0_-24px_48px_rgba(0,0,0,0.5)]" onClick={e => e.stopPropagation()}>
            <div className="max-w-[1200px] mx-auto px-8 py-8 flex items-center justify-between gap-10">
                
                {/* 1. Toggle & Master Switch */}
                <div className="flex flex-col gap-3 pr-8 border-r border-white/5">
                    <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Visibility Control</span>
                    <button 
                        onClick={() => onToggleText?.(concept.id)} 
                        className={`group relative flex items-center gap-3 px-5 py-3 rounded-2xl border transition-all active:scale-95 ${concept.includeText !== false ? 'bg-indigo-600 border-indigo-500 text-white shadow-xl shadow-indigo-900/30' : 'bg-slate-950/50 border-white/10 text-slate-500'}`}
                    >
                        <div className={`w-8 h-4 rounded-full p-0.5 transition-colors ${concept.includeText !== false ? 'bg-white/20' : 'bg-slate-800'}`}>
                            <div className={`w-3 h-3 rounded-full bg-white shadow-sm transition-transform ${concept.includeText !== false ? 'translate-x-4' : 'translate-x-0'}`} />
                        </div>
                        <span className="text-xs font-black uppercase tracking-widest">{concept.includeText !== false ? '显示文字层' : '已隐藏文字'}</span>
                    </button>
                </div>

                {shouldRenderText && (
                    <>
                        {/* 2. Anchor Selector */}
                        <div className="flex flex-col gap-3 pr-8 border-r border-white/5">
                            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest text-center">9-Grid Anchor</span>
                            <div className="grid grid-cols-3 gap-2 p-2 bg-black/40 rounded-2xl border border-white/5 shadow-inner">
                                {[6, 50, 94].map((yPos, rowIdx) => (
                                    ['left', 'center', 'right'].map((align, colIdx) => {
                                        const isActive = textAlign === align && (
                                            (rowIdx === 0 && textPos.y < 30) || 
                                            (rowIdx === 1 && textPos.y >= 30 && textPos.y <= 60) || 
                                            (rowIdx === 2 && textPos.y > 60)
                                        );
                                        return (
                                            <button 
                                                key={`${align}-${rowIdx}`} 
                                                onClick={() => handleSetAlignment(align === 'left' ? 6 : align === 'center' ? 50 : 94, yPos, align as any)} 
                                                className={`w-7 h-7 rounded-lg transition-all hover:scale-110 active:scale-90 border ${isActive ? 'bg-indigo-500 border-indigo-400 shadow-lg shadow-indigo-500/30 ring-2 ring-indigo-500/20' : 'bg-white/5 border-white/5 hover:border-white/20'}`} 
                                            />
                                        )
                                    })
                                ))}
                            </div>
                        </div>

                        {/* 3. Fine Nudge Controls */}
                        <div className="flex flex-col gap-3 pr-8 border-r border-white/5">
                            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest text-center">Pos Tuning</span>
                            <div className="grid grid-cols-3 gap-1 p-1 bg-black/30 rounded-2xl border border-white/5">
                                <div /><button onClick={() => handleNudge(0, -2)} className="w-8 h-8 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 active:bg-indigo-600 text-slate-400 hover:text-white transition-all shadow-sm"><ChevronUp size={16}/></button><div />
                                <button onClick={() => handleNudge(-2, 0)} className="w-8 h-8 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 active:bg-indigo-600 text-slate-400 hover:text-white transition-all shadow-sm"><ChevronLeft size={16}/></button>
                                <button onClick={() => handleSetAlignment(50, 50, 'center')} className="w-8 h-8 flex items-center justify-center rounded-xl bg-white/5 hover:bg-indigo-500/20 text-indigo-400 hover:text-white transition-all"><Move size={14}/></button>
                                <button onClick={() => handleNudge(2, 0)} className="w-8 h-8 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 active:bg-indigo-600 text-slate-400 hover:text-white transition-all shadow-sm"><ChevronRight size={16}/></button>
                                <div /><button onClick={() => handleNudge(0, 2)} className="w-8 h-8 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 active:bg-indigo-600 text-slate-400 hover:text-white transition-all shadow-sm"><ChevronDown size={16}/></button><div />
                            </div>
                        </div>

                        {/* 4. Style Panel */}
                        <div className="flex-1 flex flex-col gap-3">
                            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Dimensions & Color Palette</span>
                            <div className="flex items-center gap-6">
                                <div className="flex items-center gap-3">
                                    <div className="flex items-center bg-black/40 rounded-2xl border border-white/10 p-1.5 shadow-inner">
                                        <span className="px-3 text-[11px] font-black text-indigo-400 border-r border-white/5 mr-1">Title</span>
                                        <button onClick={() => handleStyleUpdate({ overlayFontSize: Math.max(10, overlayFontSize - 2) })} className="p-2.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-xl transition-colors"><path d="M5 12h14"/></button>
                                        <span className="px-2 text-xs font-mono font-bold text-white min-w-[32px] text-center">{overlayFontSize}</span>
                                        <button onClick={() => handleStyleUpdate({ overlayFontSize: Math.min(100, overlayFontSize + 2) })} className="p-2.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-xl transition-colors"><PlusIcon size={14} /></button>
                                    </div>
                                    <div className="flex items-center bg-black/40 rounded-2xl border border-white/10 p-1.5 shadow-inner">
                                        <span className="px-3 text-[11px] font-black text-sky-400 border-r border-white/5 mr-1">Sub</span>
                                        <button onClick={() => handleStyleUpdate({ subOverlayFontSize: Math.max(6, subOverlayFontSize - 1) })} className="p-2.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-xl transition-colors"><Minus size={14} /></button>
                                        <span className="px-2 text-xs font-mono font-bold text-white min-w-[32px] text-center">{subOverlayFontSize}</span>
                                        <button onClick={() => handleStyleUpdate({ subOverlayFontSize: Math.min(60, subOverlayFontSize + 1) })} className="p-2.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-xl transition-colors"><PlusIcon size={14} /></button>
                                    </div>
                                </div>
                                
                                <div className="flex items-center gap-3 bg-black/40 rounded-2xl border border-white/10 p-1.5 shadow-inner">
                                    <button onClick={() => handleStyleUpdate({ overlayTextTransform: textTransform === 'uppercase' ? 'none' : 'uppercase' })} className={`p-2.5 rounded-xl border transition-all ${textTransform === 'uppercase' ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-900/30' : 'border-transparent text-slate-500 hover:text-white hover:bg-white/5'}`} title="Toggle Case"><CaseUpper size={20} /></button>
                                    <div className="w-px h-6 bg-white/10 mx-1"></div>
                                    <div className="flex items-center gap-2.5 px-2" ref={previewColorPaletteRef}>
                                        <button onClick={() => handleStyleUpdate({ overlayColor: '#ffffff' })} className={`w-8 h-8 rounded-full border-2 transition-all hover:scale-110 ${overlayColor === '#ffffff' ? 'border-indigo-500 ring-4 ring-indigo-500/20' : 'border-slate-700 hover:border-white'} bg-white shadow-lg`} />
                                        <button onClick={() => handleStyleUpdate({ overlayColor: '#000000' })} className={`w-8 h-8 rounded-full border-2 transition-all hover:scale-110 ${overlayColor === '#000000' ? 'border-indigo-500 ring-4 ring-indigo-500/20' : 'border-slate-700 hover:border-white'} bg-black shadow-lg`} />
                                        <div className="relative">
                                            <button onClick={() => setShowPreviewColorPalette(!showPreviewColorPalette)} className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all hover:scale-110 ${showPreviewColorPalette ? 'border-indigo-500 ring-4 ring-indigo-500/20' : 'border-slate-700 hover:border-white'}`} style={{ background: overlayColor && overlayColor !== '#ffffff' && overlayColor !== '#000000' ? overlayColor : 'linear-gradient(135deg, #6366f1 0%, #ec4899 100%)' }}>
                                                {(!overlayColor || overlayColor === '#ffffff' || overlayColor === '#000000') && <Palette size={14} className="text-white drop-shadow-md" />}
                                            </button>
                                            {showPreviewColorPalette && (
                                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-6 p-4 bg-[#0A0D14] border border-white/10 rounded-[24px] shadow-[0_32px_64px_rgba(0,0,0,0.9)] w-64 z-50 animate-in fade-in zoom-in-95 slide-in-from-bottom-4">
                                                    <div className="grid grid-cols-6 gap-2 mb-4">
                                                        {['#ffffff', '#000000', '#f1f5f9', '#94a3b8', '#475569', '#1e293b', '#ef4444', '#f97316', '#f59e0b', '#84cc16', '#10b981', '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#d946ef', '#f43f5e', '#FF9900'].map(c => (
                                                            <button key={c} onClick={() => handleStyleUpdate({ overlayColor: c })} className={`w-7 h-7 rounded-lg border-2 transition-transform hover:scale-125 ${overlayColor === c ? 'border-white ring-2 ring-white/20 z-10 scale-110' : 'border-white/5'}`} style={{ backgroundColor: c }} />
                                                        ))}
                                                    </div>
                                                    <div className="pt-3 border-t border-white/5">
                                                        <div className="flex items-center gap-3 bg-black/40 rounded-xl p-2 border border-white/5">
                                                            <div className="relative w-8 h-8 rounded-lg overflow-hidden border border-white/10 shrink-0 shadow-inner"><input type="color" value={overlayColor} onChange={(e) => handleStyleUpdate({ overlayColor: e.target.value })} className="absolute inset-0 w-[150%] h-[150%] -top-[25%] -left-[25%] p-0 border-none cursor-pointer" /></div>
                                                            <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Custom Hex</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </div>
            
            {/* Panel Stats (Designer Info) */}
            <div className="px-8 py-4 bg-black/40 border-t border-white/5 flex justify-between items-center text-[9px] font-mono text-slate-600 tracking-[0.3em] uppercase">
                <span>Layout_Session_Active</span>
                <span className="flex items-center gap-4">
                   <span className="text-emerald-500/60">• Smart_Positioning_On</span>
                   <span className="text-indigo-500/60">• Typography_V2_Enabled</span>
                </span>
            </div>
          </div>
        </div>
      )}
      {isEditingPrompt && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in" onClick={() => setIsEditingPrompt(false)}>
              <div className="w-full max-w-3xl bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden m-4 flex flex-col" onClick={e => e.stopPropagation()}>
                  <div className="p-4 border-b border-white/10 bg-slate-950/50 flex justify-between items-center"><div><h3 className="text-sm font-bold text-white flex items-center gap-2"><Pencil size={16} className="text-indigo-400" /> 编辑 AI 绘画提示词</h3><p className="text-[10px] text-slate-500 mt-0.5">修改提示词将影响下一次图片生成。</p></div><button onClick={() => setIsEditingPrompt(false)} className="p-1.5 hover:bg-white/10 rounded-full text-slate-400 hover:text-white"><X size={16} /></button></div>
                  <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto custom-scrollbar">
                      <div className="bg-indigo-900/20 border border-indigo-500/20 rounded-xl p-4"><label className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5 mb-2"><Sparkles size={12}/> AI 智能修饰</label><div className="flex gap-2"><input type="text" value={refineInstruction} onChange={(e) => setRefineInstruction(e.target.value)} placeholder="输入修改指令..." className="flex-1 bg-slate-900/50 border border-indigo-500/30 rounded-lg px-3 py-2 text-xs text-white placeholder-indigo-300/40 focus:border-indigo-400 outline-none transition-colors" onKeyDown={(e) => e.key === 'Enter' && handleAiRefine()} /><button onClick={handleAiRefine} disabled={isRefining || !refineInstruction.trim()} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-2 shrink-0 shadow-lg active:scale-95">{isRefining ? <Loader2 size={14} className="animate-spin" /> : <Wand2 size={14} />}{isRefining ? 'Thinking...' : 'AI Modify'}</button></div></div>
                      <div className="space-y-2"><div className="flex justify-between items-end"><label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5"><Globe size={12}/> Chinese Translation</label><div className="flex items-center gap-2"><button onClick={handleManualTranslate} className="text-[9px] bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 px-2 py-1 rounded border border-indigo-500/20 transition-all flex items-center gap-1">{isTranslating ? <Loader2 size={10} className="animate-spin" /> : <RefreshCcw size={10} />}Translate to English</button><div className="h-4 w-px bg-white/10"></div><button onClick={() => setAutoSyncCN(!autoSyncCN)} className={`text-[9px] font-bold px-2 py-1 rounded border transition-all flex items-center gap-1 ${autoSyncCN ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-white/5 text-slate-500 border-white/5'}`}>{autoSyncCN ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}Auto-Sync EN</button></div></div><textarea className="w-full h-24 bg-black/30 border border-white/10 rounded-xl p-3 text-xs text-slate-300 outline-none focus:border-indigo-500 focus:bg-black/50 transition-all resize-none shadow-inner leading-relaxed" value={editedPromptCN} onChange={(e) => setEditedPromptCN(e.target.value)} /></div>
                      <div className="space-y-2"><label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5"><ImageIcon size={12}/> AI Visual Prompt (English)</label><textarea className={`w-full h-32 bg-black/30 border border-white/10 rounded-xl p-3 text-sm text-indigo-100 font-mono outline-none focus:border-indigo-500 focus:bg-black/50 transition-all resize-none shadow-inner leading-relaxed ${isTranslating ? 'opacity-70' : 'opacity-100'}`} value={editedPrompt} onChange={(e) => setEditedPrompt(e.target.value)} /></div>
                  </div>
                  <div className="p-4 border-t border-white/10 bg-slate-950/50 flex justify-end gap-3"><button onClick={() => setIsEditingPrompt(false)} className="px-4 py-2 hover:bg-white/5 text-slate-400 hover:text-white text-xs font-bold rounded-lg transition-colors">取消</button><button onClick={handleSavePrompt} className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-colors shadow-lg active:scale-95 flex items-center gap-2"><Save size={14} /> 保存修改</button></div>
              </div>
          </div>
      )}
      {showForkDialog && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in" onClick={() => setShowForkDialog(false)}>
              <div className="w-full max-w-lg bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden m-4" onClick={e => e.stopPropagation()}>
                  <div className="p-4 border-b border-white/10 bg-slate-950/50 flex justify-between items-center"><div><h3 className="text-sm font-bold text-white flex items-center gap-2"><GitFork size={16} className="text-fuchsia-400" /> 创建新变体</h3><p className="text-[10px] text-slate-500 mt-0.5">仅替换产品颜色或材质。</p></div><button onClick={() => setShowForkDialog(false)} className="p-1.5 hover:bg-white/10 rounded-full text-slate-400 hover:text-white"><X size={16} /></button></div>
                  <div className="p-6 space-y-5"><div className="flex p-1 bg-slate-950 rounded-lg border border-white/5"><button onClick={() => setForkMode('image')} className={`flex-1 py-1.5 text-xs font-bold rounded transition-all flex items-center justify-center gap-2 ${forkMode === 'image' ? 'bg-fuchsia-600 text-white' : 'text-slate-500'}`}><ImageIcon size={12} /> 图片参考</button><button onClick={() => setForkMode('text')} className={`flex-1 py-1.5 text-xs font-bold rounded transition-all flex items-center justify-center gap-2 ${forkMode === 'text' ? 'bg-fuchsia-600 text-white' : 'text-slate-500'}`}><Type size={12} /> 文字描述</button></div>{forkMode === 'image' ? <div className="space-y-3"><div onClick={() => variantFileInputRef.current?.click()} onDrop={handleVariantDrop} className={`border-2 border-dashed rounded-xl h-32 flex flex-col items-center justify-center cursor-pointer transition-all group relative overflow-hidden ${isDraggingVariant ? 'border-fuchsia-500 bg-fuchsia-500/20' : 'border-white/10 hover:border-fuchsia-500/50'}`}>{uploadedVariantImage ? <img src={uploadedVariantImage} className="absolute inset-0 w-full h-full object-cover opacity-60" /> : <UploadCloud size={24} className="text-slate-500" />}<p className="text-xs font-bold text-slate-300">点击 / 拖拽 / 粘贴图片</p><input type="file" ref={variantFileInputRef} className="hidden" accept="image/*" onChange={handleVariantImageUpload} /></div>{isAnalyzingVariant && <div className="text-xs text-fuchsia-400 animate-pulse">正在分析材质特征...</div>}{!isAnalyzingVariant && variantInput && <div className="bg-fuchsia-900/20 border border-fuchsia-500/30 rounded-lg p-3"><textarea value={variantInput} onChange={(e) => setVariantInput(e.target.value)} className="w-full bg-transparent border-none outline-none text-xs text-slate-200 resize-none h-16" /></div>}</div> : <textarea value={variantInput} onChange={(e) => setVariantInput(e.target.value)} placeholder="描述新变体特征..." className="w-full bg-black/30 border border-white/10 rounded-xl p-3 text-sm text-white outline-none h-32" />}</div>
                  <div className="p-4 border-t border-white/10 bg-slate-950/50 flex justify-end gap-3"><button onClick={() => setShowForkDialog(false)} className="px-4 py-2 hover:bg-white/5 text-slate-400 hover:text-white text-xs font-bold rounded-lg transition-colors">取消</button><button onClick={handleForkSubmit} disabled={!variantInput} className="px-6 py-2 bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-500 hover:to-pink-500 text-white text-xs font-bold rounded-lg transition-colors shadow-lg disabled:opacity-50">生成变体</button></div>
              </div>
          </div>
      )}
      {viewingBulletsForIndex !== null && concept.copyOptions && (
         <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in" onClick={() => setViewingBulletsForIndex(null)}>
             <div className="w-full max-w-2xl bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden m-4 flex flex-col max-h-[85vh]" onClick={e => e.stopPropagation()}>
                 <div className="p-4 border-b border-white/10 flex justify-between items-center bg-slate-950/50"><div><h3 className="text-sm font-bold text-white flex items-center gap-2"><List size={16} className="text-indigo-400" /> 五点描述</h3></div><button onClick={() => setViewingBulletsForIndex(null)} className="p-1.5 hover:bg-white/10 rounded-full text-slate-400 hover:text-white"><X size={16} /></button></div>
                 <div className="p-6 overflow-y-auto custom-scrollbar space-y-4">
                     {Array.from({ length: 5 }).map((_, i) => {
                         const currentBullets = concept.copyOptions![viewingBulletsForIndex!].bulletPoints || [];
                         return (<div key={i} className="space-y-1"><label className="text-[10px] font-bold text-slate-500 uppercase">Bullet Point {i + 1}</label><textarea className="w-full bg-black/30 border border-white/10 rounded-lg p-2 text-xs text-white outline-none h-16" value={currentBullets[i] || ''} onChange={(e) => { const newBullets = [...currentBullets]; newBullets[i] = e.target.value; onUpdateCopy?.(concept.id, viewingBulletsForIndex!, 'bulletPoints', newBullets); }} /></div>);
                     })}
                 </div>
                 <div className="p-4 border-t border-white/10 bg-slate-950/50 flex justify-end"><button onClick={() => setViewingBulletsForIndex(null)} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-colors">完成</button></div>
             </div>
         </div>
      )}
    </>
  );
};
