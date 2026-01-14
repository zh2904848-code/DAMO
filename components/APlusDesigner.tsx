import React, { useRef, useState, forwardRef, useImperativeHandle, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Loader2, Plus, ChevronUp, Rocket, Zap, Trash2, Eye, Download, Palette, Smartphone, Monitor, Sparkles, Type, Target, Layout, ChevronDown, Globe, RefreshCcw, ToggleLeft, ToggleRight, Save, Image as ImageIcon, Wand2, Maximize2, X, RefreshCw, Check, Move, Minus, Copy } from 'lucide-react';
import { ImageType } from '../types';
import type { ProductContext, ListingImageConcept, APlusManifest, APlusSlotPlan, APlusModuleSlot, APlusSlide, CopyOption, SmartLayoutData } from '../types';
import { generateAPlusManifest, generateConceptImage, translateText, refinePromptWithInstruction, recommendSmartFont, regenerateCopyOption, upscaleConceptImage, editConceptImage } from '../services/geminiService';
import { TYPOGRAPHY_OPTIONS } from '../constants';
import { CustomSelect } from './CustomSelect';
import { MagicEditCanvas } from './MagicEditCanvas';
import { useVisualSettings, useProductInfo } from '../contexts';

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

export interface APlusDesignerRef {
  getSlots: () => APlusModuleSlot[];
  setSlots: (slots: APlusModuleSlot[]) => void;
  reset: () => void;
  stop: () => void;
}

type PresetOption = {
  id: string;
  name: string;
  desc: string;
  type: ImageType;
  overlay: { position: 'right' | 'left' | 'banner'; widthPct: number; heightPct: number; insetPct?: number };
};

const PRESET_TEMPLATES: PresetOption[] = [
  { id: 'single-image-text', name: '带文本的单张高级图片', desc: '800X600px', type: ImageType.INFOGRAPHIC, overlay: { position: 'right', widthPct: 36, heightPct: 50, insetPct: 4 } },
  { id: 'background-text', name: '包含文本的高级背景图片', desc: '1464X600px', type: ImageType.INFOGRAPHIC, overlay: { position: 'banner', widthPct: (800 / 1464) * 100, heightPct: 32, insetPct: 4 } },
  { id: 'full-image', name: '高级完整图片含文本', desc: '1464X600px', type: ImageType.INFOGRAPHIC, overlay: { position: 'banner', widthPct: (800 / 1464) * 100, heightPct: 32, insetPct: 4 } },
  { id: 'quad-images-text', name: '高级四图片和文本', desc: '300X225px（X4）', type: ImageType.INFOGRAPHIC, overlay: { position: 'banner', widthPct: 85, heightPct: 22 } },
  { id: 'dual-images-text', name: '包含文本的高级双图片', desc: '600*350px（X2）', type: ImageType.INFOGRAPHIC, overlay: { position: 'banner', widthPct: 75, heightPct: 24 } }
];

interface SmartTextOverlayProps {
  data?: SmartLayoutData;
  copy: { headline?: string; subheadline?: string; bullets?: string[]; label?: string };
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

export const INITIAL_APLUS_SLOTS: APlusModuleSlot[] = Array.from({ length: 7 }).map((_, i) => ({
  id: `aplus-slot-${i + 1}`,
  name: `A+模块 ${i + 1}`,
  templateId: PRESET_TEMPLATES[0].id,
  slides: [],
  cursor: 0,
  expanded: false,
  overlaySide: 'right',
  bannerColor: 'black',
  whiteBg: false,
  tiles: [null, null, null, null],
  tileGenerating: [false, false, false, false],
  tileUpscaling: [false, false, false, false]
}));

export const APlusDesigner = forwardRef<APlusDesignerRef, { product: ProductContext; heroConcept?: ListingImageConcept; initialSlots?: APlusModuleSlot[]; onStateChange?: (slots: APlusModuleSlot[]) => void }>(({ product, heroConcept, initialSlots, onStateChange }, ref) => {
  const [slots, setSlots] = useState<APlusModuleSlot[]>(initialSlots || JSON.parse(JSON.stringify(INITIAL_APLUS_SLOTS)));
  const [busyId, setBusyId] = useState<string | null>(null);
  const { visuals, updateVisuals } = useVisualSettings();
  const [isMatchingFont, setIsMatchingFont] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [showPreviewColorPalette, setShowPreviewColorPalette] = useState(false);
  const previewColorPaletteRef = useRef<HTMLDivElement>(null);

  // Notify parent of state changes
  useEffect(() => {
    if (onStateChange) {
      onStateChange(slots);
    }
  }, [slots, onStateChange]);
  const [cropSlotIdx, setCropSlotIdx] = useState<number | null>(null);
  const [cropSlideIdx, setCropSlideIdx] = useState<number | null>(null);
  const [cropOffset, setCropOffset] = useState<number>(50);
  const [cropPreview, setCropPreview] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<boolean>(true);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewSlotIdx, setPreviewSlotIdx] = useState<number | null>(null);
  const [previewZoom, setPreviewZoom] = useState<number>(1);
  const [previewPan, setPreviewPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [previewContext, setPreviewContext] = useState<{ type: 'slide' | 'tile', index: number } | null>(null);
  const [isPreviewPanning, setIsPreviewPanning] = useState<boolean>(false);
  const [showMagicEdit, setShowMagicEdit] = useState(false);
  const [isMagicEditing, setIsMagicEditing] = useState(false);
  const [autoBusy, setAutoBusy] = useState<boolean>(false);
  const [mobileViewSlots, setMobileViewSlots] = useState<Record<string, boolean>>({});
  const startPreviewPanRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Editing Module State
  const [isVisualPromptOpen, setIsVisualPromptOpen] = useState(false);
  const [visualPromptHeight, setVisualPromptHeight] = useState<number | null>(null);
  const visualPromptRef = useRef<HTMLDivElement>(null);
  const [isResizingPrompt, setIsResizingPrompt] = useState(false);

  const [isTypographyOpen, setIsTypographyOpen] = useState(false);
  const [typographyHeight, setTypographyHeight] = useState<number | null>(null);
  const typographyRef = useRef<HTMLDivElement>(null);
  const [isResizingTypo, setIsResizingTypo] = useState(false);

  const [isCopyAnglesOpen, setIsCopyAnglesOpen] = useState(false);
  const [copyAnglesHeight, setCopyAnglesHeight] = useState<number | null>(null);
  const copyAnglesRef = useRef<HTMLDivElement>(null);
  const [isResizingCopy, setIsResizingCopy] = useState(false);
  
  const [isLayoutOpen, setIsLayoutOpen] = useState(false);
  const [layoutHeight, setLayoutHeight] = useState<number | null>(null);
  const layoutRef = useRef<HTMLDivElement>(null);
  const [isResizingLayout, setIsResizingLayout] = useState(false);

  const [editedPrompt, setEditedPrompt] = useState('');
  const [editedPromptCN, setEditedPromptCN] = useState('');
  const [refineInstruction, setRefineInstruction] = useState('');
  const [isRefining, setIsRefining] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [autoSyncCN, setAutoSyncCN] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [hoveredFontId, setHoveredFontId] = useState<string | null>(null);
  
  // Abort controller for stopping generation
  const abortControllerRef = useRef<AbortController | null>(null);

  // Resize Handlers
  useEffect(() => {
    if (!isResizingPrompt) return;
    const handleMove = (e: MouseEvent) => {
        if (!visualPromptRef.current) return;
        const rect = visualPromptRef.current.getBoundingClientRect();
        const newHeight = e.clientY - rect.top;
        setVisualPromptHeight(Math.max(100, Math.min(newHeight, 800)));
    };
    const handleUp = () => {
        setIsResizingPrompt(false);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
    };
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleUp);
    document.body.style.cursor = 'row-resize';
    document.body.style.userSelect = 'none';
    return () => {
        document.removeEventListener('mousemove', handleMove);
        document.removeEventListener('mouseup', handleUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
    };
  }, [isResizingPrompt]);

  useEffect(() => {
    if (!isResizingCopy) return;
    const handleMove = (e: MouseEvent) => {
        if (!copyAnglesRef.current) return;
        const rect = copyAnglesRef.current.getBoundingClientRect();
        const newHeight = e.clientY - rect.top;
        setCopyAnglesHeight(Math.max(100, Math.min(newHeight, 800)));
    };
    const handleUp = () => {
        setIsResizingCopy(false);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
    };
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleUp);
    document.body.style.cursor = 'row-resize';
    document.body.style.userSelect = 'none';
    return () => {
        document.removeEventListener('mousemove', handleMove);
        document.removeEventListener('mouseup', handleUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
    };
  }, [isResizingCopy]);

  useEffect(() => {
    if (!isResizingLayout) return;
    const handleMove = (e: MouseEvent) => {
        if (!layoutRef.current) return;
        const rect = layoutRef.current.getBoundingClientRect();
        const newHeight = e.clientY - rect.top;
        setLayoutHeight(Math.max(100, Math.min(newHeight, 800)));
    };
    const handleUp = () => {
        setIsResizingLayout(false);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
    };
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleUp);
    document.body.style.cursor = 'row-resize';
    document.body.style.userSelect = 'none';
    return () => {
        document.removeEventListener('mousemove', handleMove);
        document.removeEventListener('mouseup', handleUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
    };
  }, [isResizingLayout]);

  useEffect(() => {
    if (!isResizingTypo) return;
    const handleMove = (e: MouseEvent) => {
        if (!typographyRef.current) return;
        const rect = typographyRef.current.getBoundingClientRect();
        const newHeight = e.clientY - rect.top;
        setTypographyHeight(Math.max(100, Math.min(newHeight, 800)));
    };
    const handleUp = () => {
        setIsResizingTypo(false);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
    };
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleUp);
    document.body.style.cursor = 'row-resize';
    document.body.style.userSelect = 'none';
    return () => {
        document.removeEventListener('mousemove', handleMove);
        document.removeEventListener('mouseup', handleUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
    };
  }, [isResizingTypo]);

  useEffect(() => {
      if (!isVisualPromptOpen || !editedPromptCN || !autoSyncCN) return;
      const timer = setTimeout(async () => {
          setIsTranslating(true);
          try {
              const translated = await translateText(editedPromptCN, 'en');
              setEditedPrompt(translated);
          } finally { setIsTranslating(false); }
      }, 1200); 
      return () => clearTimeout(timer);
  }, [editedPromptCN, autoSyncCN, isVisualPromptOpen]);

  useImperativeHandle(ref, () => ({
    getSlots: () => slots,
    setSlots: (newSlots: APlusModuleSlot[]) => {
      setSlots(newSlots);
    },
    reset: () => {
      setSlots(JSON.parse(JSON.stringify(INITIAL_APLUS_SLOTS)));
      setBusyId(null);
      setAutoBusy(false);
    },
    stop: () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      setAutoBusy(false);
      setBusyId(null);
    }
  }));

  const buildConcept = (slot: APlusModuleSlot): ListingImageConcept => {
    const tpl = PRESET_TEMPLATES.find(t => t.id === slot.templateId) || PRESET_TEMPLATES[0];
    const base = heroConcept;
    return {
      id: `${slot.id}-${Date.now()}`,
      order: 1,
      type: tpl.type,
      title: tpl.name,
      visualDescription: slot.visualDescription || base?.visualDescription || '',
      aiPrompt: '',
      textOverlay: base?.textOverlay || '',
      sellingPointFocus: base?.sellingPointFocus || '展示核心价值',
      layoutAdvice: base?.layoutAdvice || '',
      includeText: product.includeText,
      overlayFontSize: base?.overlayFontSize || 16,
      subOverlayFontSize: base?.subOverlayFontSize || 10
    };
  };

  const getTemplateName = (templateId: string) => {
    return PRESET_TEMPLATES.find(t => t.id === templateId)?.name || templateId;
  };

  const applyManifestToSlots = (manifest: APlusManifest) => {
    setSlots(prev =>
      prev.map((s, idx) => {
        const plan = (manifest.slots || []).find(p => p.slotIndex === idx);
        if (!plan) return s;
        const isQuad = plan.templateId === 'quad-images-text';
        const isDual = plan.templateId === 'dual-images-text';
        const tileCount = isQuad ? 4 : (isDual ? 2 : 0);
        
        const mainVisualDesc = plan.images?.[0]?.visualDescription || '';
        const mainVisualDescCN = plan.images?.[0]?.visualDescriptionCN || '';

        const initialCopyOption: CopyOption | undefined = plan.copy ? {
            label: 'AI Generated',
            headline: plan.copy.headline || '',
            subheadline: plan.copy.subheadline || '',
            bulletPoints: plan.copy.bullets,
            headlineCN: plan.copy.headlineCN,
            subheadlineCN: plan.copy.subheadlineCN,
            bulletPointsCN: plan.copy.bulletsCN
        } : undefined;

        return {
          ...s,
          templateId: plan.templateId,
          role: plan.role,
          copy: plan.copy,
          visualDescription: mainVisualDesc,
          visualDescriptionCN: mainVisualDescCN,
          copyOptions: initialCopyOption ? [initialCopyOption] : [],
          selectedCopyIndex: 0,
          slides: [],
          cursor: 0,
          whiteBg: false,
          tiles: tileCount ? Array(4).fill(null) : s.tiles,
          tileGenerating: tileCount ? Array(4).fill(false) : s.tileGenerating
        };
      })
    );
  };

  const fillSlotSlide = (slotIndex: number, url: string, visualDescription?: string) => {
    setSlots(prev =>
      prev.map((s, i) => {
        if (i !== slotIndex) return s;
        // For auto-generation, we want to replace the placeholder with the result
        // This avoids duplicates if the state update logic overlaps
        const slides = [{ url, generating: false }];
        return { ...s, slides, cursor: 0, ...(visualDescription ? { visualDescription } : {}) };
      })
    );
  };

  const setSlotSlideGenerating = (slotIndex: number, generating: boolean) => {
    setSlots(prev =>
      prev.map((s, i) => {
        if (i !== slotIndex) return s;
        if (!generating) return { ...s, slides: s.slides.filter(sl => !sl.generating) };
        const slides = [...s.slides, { generating: true }];
        return { ...s, slides, cursor: slides.length - 1 };
      })
    );
  };

  const setTileGenerating = (slotIndex: number, tileIdx: number, generating: boolean) => {
    setSlots(prev =>
      prev.map((s, i) => {
        if (i !== slotIndex) return s;
        const g = (s.tileGenerating || []).slice();
        while (g.length < 4) g.push(false);
        g[tileIdx] = generating;
        return { ...s, tileGenerating: g };
      })
    );
  };

  const fillTile = (slotIndex: number, tileIdx: number, url: string) => {
    setSlots(prev =>
      prev.map((s, i) => {
        if (i !== slotIndex) return s;
        const tiles = (s.tiles || []).slice();
        while (tiles.length < 4) tiles.push(null);
        tiles[tileIdx] = url;
        return { ...s, tiles };
      })
    );
  };

  const generateForSlotPlan = async (plan: APlusSlotPlan, signal?: AbortSignal) => {
    const slotIndex = plan.slotIndex;
    const templateId = plan.templateId;
    const isQuad = templateId === 'quad-images-text';
    const isDual = templateId === 'dual-images-text';
    const isSingle = templateId === 'single-image-text';
    const tplName = getTemplateName(templateId);

    if (isQuad || isDual) {
      const count = isQuad ? 4 : 2;
      const targetW = isQuad ? 300 : 650;
      const targetH = isQuad ? 225 : 350;
      const ratio = isQuad ? '4:3' : '16:9';
      const overrideProduct = { ...product, aspectRatio: ratio as any };

      for (let i = 0; i < count; i++) {
        if (signal?.aborted) return;
        const imgPlan = plan.images?.[i];
        const concept: ListingImageConcept = {
          id: `aplus-auto-${slotIndex}-tile-${i}-${Date.now()}`,
          order: i + 1,
          type: imgPlan?.type || ImageType.CLOSEUP,
          title: `Tile ${i + 1}`,
          visualDescription: imgPlan?.visualDescription || heroConcept?.visualDescription || '',
          visualDescriptionCN: imgPlan?.visualDescriptionCN || '',
          aiPrompt: '',
          textOverlay: '',
          sellingPointFocus: imgPlan?.sourceFeature || '展示核心价值',
          layoutAdvice: '',
          includeText: product.includeText,
          overlayFontSize: 16,
          subOverlayFontSize: 10
        };
        setTileGenerating(slotIndex, i, true);
        try {
          const res = await generateConceptImage(concept, overrideProduct, undefined, { signal });
          const cropped = await makeFixedPreview(res.url, targetW, targetH);
          fillTile(slotIndex, i, cropped);
        } catch (err) {
          if ((err as any).name === 'AbortError') throw err;
          console.error(`Auto-generate tile failed for slot ${slotIndex} tile ${i}`, err);
        } finally {
          setTileGenerating(slotIndex, i, false);
        }
      }
      return;
    }

    const imgPlan = plan.images?.[0];
    const overrideProduct = { ...product, aspectRatio: (isSingle ? '4:3' : '16:9') as any };
    
    // Enhance prompt to ensure generation success and quality
    const baseDesc = imgPlan?.visualDescription || heroConcept?.visualDescription || '';
    const enhancedDesc = `${baseDesc}. High-quality lifestyle photography with rich contextual environment. Soft natural lighting. Depth of field.
    [COMPOSITION]: Wide angle shot. Subject MUST be vertically centered. Leave 30% empty margin at top and bottom to allow for wide cropping. Ensure head and feet are fully visible.
    NO PLAIN WHITE BACKGROUND. NO STUDIO ISOLATION.`;
    
    const concept: ListingImageConcept = {
      id: `aplus-auto-${slotIndex}-slide-${Date.now()}`,
      order: 1,
      type: imgPlan?.type || ImageType.LIFESTYLE,
      title: tplName,
      visualDescription: enhancedDesc,
      visualDescriptionCN: imgPlan?.visualDescriptionCN || '',
      aiPrompt: '',
      textOverlay: '',
      sellingPointFocus: imgPlan?.sourceFeature || '展示核心价值',
      layoutAdvice: '',
      includeText: product.includeText,
      overlayFontSize: 16,
      subOverlayFontSize: 10
    };

    setSlotSlideGenerating(slotIndex, true);
    try {
      const res = await generateConceptImage(concept, overrideProduct, undefined, { signal });
      const finalUrl = await (isSingle ? makeFixedPreview(res.url, 800, 600) : makeCropPreview(res.url, 50));
      fillSlotSlide(slotIndex, finalUrl, enhancedDesc);
    } catch (err) {
      if ((err as any).name === 'AbortError') throw err;
      console.error('Auto-generate failed for slot', slotIndex, err);
    } finally {
      setSlotSlideGenerating(slotIndex, false);
    }
  };

  const handleAutoGenerateAPlus = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (autoBusy) return;
    
    const controller = new AbortController();
    abortControllerRef.current = controller;
    
    setAutoBusy(true);
    try {
      const manifest: APlusManifest = await generateAPlusManifest(product, { signal: controller.signal });
      applyManifestToSlots(manifest);
      
      // Wait for React render to update DOM with new templates
      await new Promise(r => setTimeout(r, 100));

      const ordered = [...(manifest.slots || [])].sort((a, b) => a.slotIndex - b.slotIndex);
      for (const plan of ordered) {
        if (controller.signal.aborted) break;
        
        // Scroll to the current slot being generated for better UX
        const el = document.getElementById(`aplus-slot-${plan.slotIndex + 1}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        try {
          await generateForSlotPlan(plan, controller.signal);
        } catch (err) {
          if ((err as any).name === 'AbortError') break;
          console.error(`Failed to generate slot ${plan.slotIndex}`, err);
        }
      }
    } catch (err) {
       if ((err as any).name !== 'AbortError') {
          console.error("Manifest generation failed", err);
       }
    } finally {
      if (abortControllerRef.current === controller) {
         abortControllerRef.current = null;
      }
      setAutoBusy(false);
    }
  };

  const handleAddEmptySlide = (slotIndex: number) => {
    setSlots(prev =>
      prev.map((s, i) =>
        i === slotIndex
          ? { ...s, slides: [...s.slides, { generating: false }], cursor: s.slides.length }
          : s
      )
    );
  };

  const toggleOverlaySide = (slotIndex: number) => {
    setSlots(prev =>
      prev.map((s, i) =>
        i === slotIndex ? { ...s, overlaySide: s.overlaySide === 'left' ? 'right' : 'left' } : s
      )
    );
  };
  const toggleBannerColor = (slotIndex: number) => {
    setSlots(prev =>
      prev.map((s, i) =>
        i === slotIndex ? { ...s, bannerColor: s.bannerColor === 'black' ? 'white' : 'black' } : s
      )
    );
  };
  const handleDeleteCurrentSlide = (slotIndex: number) => {
    setSlots(prev =>
      prev.map((s, i) => {
        if (i !== slotIndex) return s;
        if (s.slides.length === 0) return s;
        const newSlides = s.slides.filter((_, idx) => idx !== s.cursor);
        const newCursor = Math.max(0, Math.min(s.cursor, newSlides.length - 1));
        return { ...s, slides: newSlides, cursor: newCursor };
      })
    );
  };
  // Helper to update current slot
  const handlePreviewOpen = (slotIdx: number, url: string, context?: { type: 'slide' | 'tile', index: number }) => {
      setPreviewUrl(url);
      setPreviewSlotIdx(slotIdx);
      setPreviewContext(context || null);
      setPreviewZoom(1);
      setPreviewPan({ x: 0, y: 0 });
      
      // Initialize edit states
      const slot = slots[slotIdx];
      setEditedPrompt(slot.visualDescription || heroConcept?.visualDescription || '');
      setEditedPromptCN(slot.visualDescriptionCN || '');
      setIsVisualPromptOpen(true); // Auto open visual prompt
      setIsCopyAnglesOpen(true); // Auto open copy angles

      // Fallback: If copy exists but copyOptions is empty, create a default option
      if (slot.copy && (!slot.copyOptions || slot.copyOptions.length === 0)) {
           const defaultOption: CopyOption = {
               label: 'AI Generated',
               headline: slot.copy.headline || '',
               subheadline: slot.copy.subheadline || '',
               bulletPoints: slot.copy.bullets
           };
           setSlots(prev => prev.map((s, i) => i === slotIdx ? { ...s, copyOptions: [defaultOption], selectedCopyIndex: 0 } : s));
      }
  };

  useEffect(() => {
    if (previewSlotIdx === null || !previewContext) return;
    const slot = slots[previewSlotIdx];
    if (!slot) return;

    let newUrl: string | null = null;
    if (previewContext.type === 'slide') {
       const slide = slot.slides[previewContext.index];
       if (slide) {
           newUrl = mobileViewSlots[slot.id] ? slide.mobileUrl || null : slide.url || null;
       }
    } else if (previewContext.type === 'tile') {
       newUrl = slot.tiles?.[previewContext.index] || null;
    }

    if (newUrl && newUrl !== previewUrl) {
       setPreviewUrl(newUrl);
    }
  }, [slots, previewSlotIdx, previewContext, mobileViewSlots, previewUrl]);

  const updateCurrentSlot = (updates: Partial<APlusModuleSlot>) => {
    if (previewSlotIdx === null) return;
    setSlots(prev => prev.map((s, i) => i === previewSlotIdx ? { ...s, ...updates } : s));
  };

  const handleAiRefine = async () => {
    if (previewSlotIdx === null) return;
    const slot = slots[previewSlotIdx];
    if (!refineInstruction.trim()) return;
    
    setIsRefining(true);
    try {
      const refined = await refinePromptWithInstruction(editedPrompt || slot.visualDescription || '', refineInstruction);
      if (refined && typeof refined === 'object') {
        setEditedPrompt(refined.visualDescription);
        setEditedPromptCN(refined.visualDescriptionCN);
        // updateCurrentSlot({ visualDescription: refined.visualDescription, visualDescriptionCN: refined.visualDescriptionCN });
      }
      setRefineInstruction('');
    } catch (e) {
      console.error(e);
    } finally {
      setIsRefining(false);
    }
  };

  const handleManualTranslate = async () => {
     if (!editedPromptCN) return;
     setIsTranslating(true);
     try {
       const en = await translateText(editedPromptCN, 'en');
       setEditedPrompt(en);
       // updateCurrentSlot({ visualDescription: en });
     } catch(e) {
       console.error(e);
     } finally {
       setIsTranslating(false);
     }
  };

  const handleCopyPrompt = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
        if (previewSlotIdx === null) return;
        const slot = slots[previewSlotIdx];
        const text = `[AI Image Prompt]:\n${editedPrompt || slot.visualDescription || ''}\n\n[CN Translation]:\n${editedPromptCN || slot.visualDescriptionCN || 'N/A'}`;
        await navigator.clipboard.writeText(text);
        setCopiedPrompt(true); setTimeout(() => setCopiedPrompt(false), 2000);
    } catch (err) {}
  };

  const handleRegenerateCopy = async (slotIdx: number, copyIdx: number) => {
      const s = slots[slotIdx];
      if (!s.copyOptions || !s.copyOptions[copyIdx] || regeneratingCopyIndex !== null) return;
      
      setRegeneratingCopyIndex(copyIdx);
      try {
           const concept: any = {
               id: s.id,
               type: 'aplus_module',
               visualDescription: s.visualDescription,
               visualDescriptionCN: s.visualDescriptionCN,
               copyOptions: s.copyOptions
           };
           
           const newOption = await regenerateCopyOption(concept, product, copyIdx);
           
           if (newOption) {
               setSlots(prev => prev.map((sl, i) => {
                   if (i !== slotIdx) return sl;
                   const newOpts = [...(sl.copyOptions || [])];
                   newOpts[copyIdx] = newOption;
                   
                   const updates: any = { copyOptions: newOpts };
                   if (sl.selectedCopyIndex === copyIdx) {
                       updates.copy = { 
                           headline: newOption.headline, 
                           subheadline: newOption.subheadline,
                           bullets: newOption.bulletPoints 
                       };
                   }
                   return { ...sl, ...updates };
               }));
           }
      } catch (e) {
          console.error("Copy regeneration failed", e);
      } finally {
          setRegeneratingCopyIndex(null);
      }
  };

  const handleSmartMatchFont = async () => {
    setIsMatchingFont(true);
    try {
        const recommendedId = await recommendSmartFont({ ...product, ...visuals });
        if (recommendedId && typeof recommendedId === 'string') {
            updateVisuals({ fontStyle: recommendedId });
        }
    } catch (e) {
        console.error(e);
    } finally {
        setIsMatchingFont(false);
    }
  };

  const handleStyleUpdate = (updates: any) => {
    updateCurrentSlot(updates);
  };

  const handleSetAlignment = (x: number, y: number, align: 'left' | 'center' | 'right') => {
      updateCurrentSlot({ overlayPosition: { x, y }, textAlignment: align });
  };

  const handleSmartLayout = (layoutId: string) => {
    const presets: Record<string, Partial<APlusModuleSlot>> = {
        'minimal': { textAlignment: 'left', overlayPosition: { x: 10, y: 10 }, overlayTextTransform: 'none' },
        'tech_hud': { textAlignment: 'left', overlayPosition: { x: 5, y: 5 }, overlayTextTransform: 'uppercase' },
        'luxury_line': { textAlignment: 'center', overlayPosition: { x: 50, y: 80 }, overlayTextTransform: 'uppercase' },
        'impact_box': { textAlignment: 'center', overlayPosition: { x: 50, y: 50 }, overlayTextTransform: 'uppercase' },
        'editorial': { textAlignment: 'right', overlayPosition: { x: 90, y: 50 }, overlayTextTransform: 'none' },
        'organic_badge': { textAlignment: 'center', overlayPosition: { x: 50, y: 50 }, overlayTextTransform: 'none' }
    };
    const preset = presets[layoutId];
    if (preset) {
        updateCurrentSlot(preset);
    }
  };
  
  const handleNudge = (dx: number, dy: number) => {
      if (previewSlotIdx === null) return;
      const slot = slots[previewSlotIdx];
      const current = slot.overlayPosition || { x: 50, y: 50 };
      updateCurrentSlot({ overlayPosition: { x: current.x + dx, y: current.y + dy } });
  };



  const [regeneratingCopyIndex, setRegeneratingCopyIndex] = useState<number | null>(null);

  const handleSelectCopy = (slotIdx: number, copyIdx: number) => {
    const s = slots[slotIdx];
    if (!s.copyOptions || !s.copyOptions[copyIdx]) return;
    const sel = s.copyOptions[copyIdx];
    updateCurrentSlot({
      selectedCopyIndex: copyIdx,
      copy: {
        headline: sel.headline,
        subheadline: sel.subheadline,
        bullets: s.copy?.bullets
      }
    });
  };

  const handleUpdateCopy = (slotIdx: number, copyIdx: number, field: 'headline' | 'subheadline' | 'headlineCN' | 'subheadlineCN', val: string) => {
    const s = slots[slotIdx];
    if (!s.copyOptions) return;
    const newOpts = [...s.copyOptions];
    newOpts[copyIdx] = { ...newOpts[copyIdx], [field]: val };
    
    // If updating selected, update main copy too
    const updates: any = { copyOptions: newOpts };
    if (s.selectedCopyIndex === copyIdx) {
       updates.copy = { ...s.copy, [field]: val };
    }
    updateCurrentSlot(updates);
  };

  const handleDownloadComposed = async () => {
      if (previewSlotIdx === null || !previewUrl) return;
      const slot = slots[previewSlotIdx];
      setIsDownloading(true);
      try {
          const font = TYPOGRAPHY_OPTIONS.find(t => t.id === visuals.fontStyle) || TYPOGRAPHY_OPTIONS[0];
          await downloadComposedImage(
              previewUrl,
              { headline: slot.copy?.headline || '', subheadline: slot.copy?.subheadline || '', label: 'Main' },
              slot.overlayPosition || { x: 50, y: 50 },
              font,
              slot.overlayFontSize || 16,
              slot.subOverlayFontSize || 10,
              slot.overlayColor || '#ffffff',
              slot.textAlignment || 'left',
              slot.overlayTextTransform || 'none',
              1464, 
              `aplus_composed_${Date.now()}.png`
          );
      } catch (e) {
          console.error(e);
      } finally {
          setIsDownloading(false);
      }
  };

  const handlePreviewCurrent = (slotIndex: number) => {
    const s = slots[slotIndex];
    const isMobile = mobileViewSlots[s.id];
    const currentSlide = s.slides[s.cursor];
    const u = isMobile ? currentSlide?.mobileUrl : currentSlide?.url;
    
    if (u) {
      handlePreviewOpen(slotIndex, u, { type: 'slide', index: s.cursor });
    }
  };

  const handlePreviewTile = (slotIndex: number, tileIdx: number) => {
    const s = slots[slotIndex];
    const u = s.tiles?.[tileIdx] || null;
    if (u) {
      handlePreviewOpen(slotIndex, u, { type: 'tile', index: tileIdx });
    }
  };
  const handleDownloadCurrent = (slotIndex: number) => {
    const s = slots[slotIndex];
    const isMobileView = mobileViewSlots[s.id];
    const currentSlide = s.slides[s.cursor];
    
    // Determine which URL to download
    const u = isMobileView ? currentSlide?.mobileUrl : currentSlide?.url;
    
    if (!u) return;
    const a = document.createElement('a');
    a.href = u;
    a.download = `aplus_${slots[slotIndex].id}_${isMobileView ? 'mobile_' : ''}${Date.now()}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };
  const handleDownloadTile = (slotIndex: number, tileIdx: number) => {
    const s = slots[slotIndex];
    const u = s.tiles?.[tileIdx] || null;
    if (!u) return;
    const a = document.createElement('a');
    a.href = u;
    a.download = `aplus_${slots[slotIndex].id}_tile_${tileIdx + 1}_${Date.now()}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handlePreviewMouseDown = (e: React.MouseEvent) => {
    if (e.button === 1) {
      e.preventDefault();
      e.stopPropagation();
      setIsPreviewPanning(true);
      startPreviewPanRef.current = { x: e.clientX, y: e.clientY };
    }
  };
  const handlePreviewMouseMove = (e: React.MouseEvent) => {
    if (isPreviewPanning) {
      e.preventDefault();
      e.stopPropagation();
      const dx = e.clientX - startPreviewPanRef.current.x;
      const dy = e.clientY - startPreviewPanRef.current.y;
      setPreviewPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
      startPreviewPanRef.current = { x: e.clientX, y: e.clientY };
    }
  };
  const handlePreviewMouseUp = () => setIsPreviewPanning(false);
  const handlePreviewWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const delta = -e.deltaY * 0.001;
    setPreviewZoom(prev => Math.min(Math.max(0.5, prev + delta), 4));
  };

  const getFeatureOffsetForSlot = (targetSlotIndex: number) => {
    let offset = 0;
    for (let i = 0; i < targetSlotIndex; i++) {
        const s = slots[i];
        if (s.templateId === 'quad-images-text') offset += 4;
        else if (s.templateId === 'dual-images-text') offset += 2;
        else offset += 1;
    }
    return offset;
  };

  const handleGenerateSlide = async (slotIndex: number) => {
    const slot = slots[slotIndex];
    if (!slot.templateId) return;
    
    const controller = new AbortController();
    abortControllerRef.current = controller;
    
    setBusyId(slot.id);
    const isQuad = slot.templateId === 'quad-images-text';
    const isDual = slot.templateId === 'dual-images-text';

    if (!isQuad && !isDual) {
      setSlots(prev =>
        prev.map((s, i) => {
          if (i !== slotIndex) return s;
          // REGENERATE LOGIC:
          // If slides exist, we regenerate the CURRENT one (replace it).
          // If no slides, we add the first one.
          if (s.slides.length > 0) {
            const newSlides = [...s.slides];
            newSlides[s.cursor] = { generating: true };
            return { ...s, whiteBg: false, slides: newSlides };
          }
          return { ...s, whiteBg: false, slides: [{ generating: true }], cursor: 0 };
        })
      );
    } else {
      const initGen = isQuad ? [true, true, true, true] : [true, true];
      setSlots(prev =>
        prev.map((s, i) => (i === slotIndex ? { ...s, whiteBg: false, tileGenerating: initGen } : s))
      );
    }
    try {
      const concept = buildConcept(slot);
      const isSingle = slot.templateId === 'single-image-text';
      
      if (isQuad || isDual) {
        const count = isQuad ? 4 : 2;
        const targetW = isQuad ? 300 : 650;
        const targetH = isQuad ? 225 : 350;
        const ratio = isQuad ? '4:3' : '16:9';

        const overrideProduct = { ...product, aspectRatio: ratio as any };
        // Deduplicate features
        const rawFeatures = (product.features || []).filter(f => f.description && f.description.trim().length > 0);
        const allFeatures = Array.from(new Map(rawFeatures.map(f => [f.description, f])).values());
        
        const featureOffset = getFeatureOffsetForSlot(slotIndex);
        const baseDesc = concept.visualDescription || '';
        const descs = Array.from({ length: count }).map((_, i) => {
          const featureIdx = (featureOffset + i) % Math.max(1, allFeatures.length);
          const f = allFeatures[featureIdx];
          if (f) {
            const mk = f.marketingAngle ? ` ${f.marketingAngle}` : '';
            const emo = f.emotionalValue ? ` ${f.emotionalValue}` : '';
            return `${baseDesc}. High-quality lifestyle or contextual shot highlighting the SELLING POINT and BENEFIT of: ${f.description}.${mk}${emo} PRODUCT ONLY. NO HUMANS OR HANDS. NO COLLAGE. Compose for ${ratio} safe area. Professional lighting. NO PLAIN WHITE BACKGROUND. NO STUDIO ISOLATION.`;
          }
          return `${baseDesc}. High-quality lifestyle or contextual shot highlighting key product feature. PRODUCT ONLY. NO HUMANS OR HANDS. NO COLLAGE. Compose for ${ratio} safe area. Professional lighting. NO PLAIN WHITE BACKGROUND. NO STUDIO ISOLATION.`;
        });
        const conceptsPerTile = descs.map((d, idx) => ({ ...concept, id: `${concept.id}-tile-${idx}`, title: `Tile ${idx + 1}`, type: ImageType.CLOSEUP, visualDescription: d }));
        const genPromises = conceptsPerTile.map(c => generateConceptImage(c, overrideProduct, undefined, { signal: controller.signal }));
        const results = await Promise.all(genPromises);
        const tiles = await Promise.all(results.map(r => makeFixedPreview(r.url, targetW, targetH)));
        setSlots(prev =>
          prev.map((s, i) =>
            i === slotIndex
              ? { ...s, tiles, tileGenerating: Array(count).fill(false) }
              : s
          )
        );
      } else {
        const overrideProduct = { ...product, aspectRatio: (isSingle ? '4:3' : '16:9') as any };
        
        // Enhance prompt to prevent white background and ensure lifestyle context
        const baseDesc = concept.visualDescription || '';
        const enhancedDesc = `${baseDesc}. High-quality lifestyle photography with rich contextual environment. Soft natural lighting. Depth of field.
        [COMPOSITION]: Wide angle shot. Subject MUST be vertically centered. Leave 30% empty margin at top and bottom to allow for wide cropping. Ensure head and feet are fully visible.
        NO PLAIN WHITE BACKGROUND. NO STUDIO ISOLATION.`;
        const enhancedConcept = { ...concept, visualDescription: enhancedDesc };

        const res = await generateConceptImage(enhancedConcept, overrideProduct, undefined, { signal: controller.signal });
        const cropped = await (isSingle ? makeFixedPreview(res.url, 800, 600) : makeCropPreview(res.url));
        setSlots(prev =>
          prev.map((s, i) =>
            i === slotIndex
              ? {
                  ...s,
                  visualDescription: enhancedDesc,
                  slides: s.slides.map((sl, idx) => (idx === s.cursor ? { url: cropped, generating: false } : sl)),
                  // Cursor stays same
                }
              : s
          )
        );
      }
    } catch (err) {
      if ((err as any).name === 'AbortError') {
        console.log('Slide generation aborted');
      } else {
        console.error('Slide generation failed', err);
      }
      setSlots(prev =>
        prev.map((s, i) => {
          if (i !== slotIndex) return s;
          const isQuad = s.templateId === 'quad-images-text';
          const isDual = s.templateId === 'dual-images-text';
          if (isQuad || isDual) {
            const count = isQuad ? 4 : 2;
            return { ...s, tileGenerating: Array(count).fill(false) };
          }
          return { ...s, slides: s.slides.map((sl, idx) => (idx === s.cursor ? { ...sl, generating: false } : sl)) };
        })
      );
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setBusyId(null);
    }
  };
  const regenerateTile = async (slotIndex: number, tileIdx: number) => {
    const slot = slots[slotIndex];
    if (slot.templateId !== 'quad-images-text' && slot.templateId !== 'dual-images-text') return;
    
    const controller = new AbortController();
    abortControllerRef.current = controller;
    
    setSlots(prev =>
      prev.map((s, i) => (i === slotIndex ? { ...s, tileGenerating: s.tileGenerating?.map((g, idx) => idx === tileIdx ? true : g) } : s))
    );
    try {
      const isQuad = slot.templateId === 'quad-images-text';
      const count = isQuad ? 4 : 2;
      const targetW = isQuad ? 300 : 650;
      const targetH = isQuad ? 225 : 350;
      const ratio = isQuad ? '4:3' : '16:9';

      const concept = buildConcept(slot);
      const overrideProduct = { ...product, aspectRatio: ratio as any };
      const allFeatures = (product.features || []).filter(f => f.description && f.description.trim().length > 0);
      const featureOffset = getFeatureOffsetForSlot(slotIndex);
      const baseDesc = concept.visualDescription || '';
      
      const featureIdx = (featureOffset + tileIdx) % Math.max(1, allFeatures.length);
      const f = allFeatures[featureIdx];

      const mk = f?.marketingAngle ? ` ${f?.marketingAngle}` : '';
      const emo = f?.emotionalValue ? ` ${f?.emotionalValue}` : '';
      const d = f
        ? `${baseDesc}. High-quality lifestyle or contextual shot highlighting the SELLING POINT and BENEFIT of: ${f.description}.${mk}${emo} PRODUCT ONLY. NO HUMANS OR HANDS. NO COLLAGE. Compose for ${ratio} safe area. Professional lighting. NO PLAIN WHITE BACKGROUND. NO STUDIO ISOLATION.`
        : `${baseDesc}. High-quality lifestyle or contextual shot highlighting key product feature. PRODUCT ONLY. NO HUMANS OR HANDS. NO COLLAGE. Compose for ${ratio} safe area. Professional lighting. NO PLAIN WHITE BACKGROUND. NO STUDIO ISOLATION.`;
      const tileConcept = { ...concept, id: `${concept.id}-tile-${tileIdx}`, title: `Tile ${tileIdx + 1}`, type: ImageType.CLOSEUP, visualDescription: d };
      const res = await generateConceptImage(tileConcept, overrideProduct, undefined, { signal: controller.signal });
      const cropped = await makeFixedPreview(res.url, targetW, targetH);
      setSlots(prev =>
        prev.map((s, i) => {
          if (i !== slotIndex) return s;
          const newTiles = (s.tiles || []).slice();
          newTiles[tileIdx] = cropped;
          const newGen = (s.tileGenerating || []).slice();
          newGen[tileIdx] = false;
          return { ...s, tiles: newTiles, tileGenerating: newGen };
        })
      );
    } catch (err) {
      if ((err as any).name === 'AbortError') {
        console.log('Tile regeneration aborted');
      } else {
        console.error('Tile regeneration failed', err);
      }
      setSlots(prev =>
        prev.map((s, i) => {
          if (i !== slotIndex) return s;
          const newGen = (s.tileGenerating || []).slice();
          newGen[tileIdx] = false;
          return { ...s, tileGenerating: newGen };
        })
      );
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };

  const handleUpscaleForAPlus = async (slotIdx: number, context: { type: 'slide' | 'tile', index: number }) => {
    const slot = slots[slotIdx];
    if (!slot) return;

    let imageUrl: string | undefined;
    if (context.type === 'slide') {
      imageUrl = slot.slides[context.index]?.url;
    } else {
      imageUrl = slot.tiles?.[context.index] || undefined;
    }

    if (!imageUrl) return;

    // Set loading state
    setSlots(prev => prev.map((s, i) => {
        if (i !== slotIdx) return s;
        if (context.type === 'slide') {
            const newSlides = [...s.slides];
            if (newSlides[context.index]) {
                newSlides[context.index] = { ...newSlides[context.index], isUpscaling: true };
            }
            return { ...s, slides: newSlides };
        } else {
            const newTileUpscaling = [...(s.tileUpscaling || [])];
            newTileUpscaling[context.index] = true;
            return { ...s, tileUpscaling: newTileUpscaling };
        }
    }));

    try {
        // Construct a dummy concept for upscaleConceptImage
        const dummyConcept: ListingImageConcept = {
            id: `aplus-${slotIdx}-${context.type}-${context.index}`,
            type: ImageType.INFOGRAPHIC,
            title: 'APlus Image',
            visualDescription: slot.visualDescription || 'Upscale',
            aiPrompt: 'Upscale',
            textOverlay: '',
            sellingPointFocus: '',
            layoutAdvice: '',
            generatedImageUrl: imageUrl,
            order: 0 // dummy
        };
        const { url } = await upscaleConceptImage(imageUrl, dummyConcept, product);
        
        // Update URL and clear loading state
        setSlots(prev => prev.map((s, i) => {
            if (i !== slotIdx) return s;
            if (context.type === 'slide') {
                const newSlides = [...s.slides];
                if (newSlides[context.index]) {
                    newSlides[context.index] = { ...newSlides[context.index], url: url, isUpscaling: false };
                }
                return { ...s, slides: newSlides };
            } else {
                const newTiles = [...(s.tiles || [])];
                newTiles[context.index] = url;
                const newTileUpscaling = [...(s.tileUpscaling || [])];
                newTileUpscaling[context.index] = false;
                return { ...s, tiles: newTiles, tileUpscaling: newTileUpscaling };
            }
        }));
    } catch (e) {
        console.error("Upscale failed", e);
        // Clear loading state on error
        setSlots(prev => prev.map((s, i) => {
            if (i !== slotIdx) return s;
            if (context.type === 'slide') {
                const newSlides = [...s.slides];
                if (newSlides[context.index]) {
                    newSlides[context.index] = { ...newSlides[context.index], isUpscaling: false };
                }
                return { ...s, slides: newSlides };
            } else {
                const newTileUpscaling = [...(s.tileUpscaling || [])];
                newTileUpscaling[context.index] = false;
                return { ...s, tileUpscaling: newTileUpscaling };
            }
        }));
    }
  };

  const handleMagicEditConfirm = async (maskBase64: string | undefined, instruction: string) => {
      if (!previewUrl || !previewContext || previewSlotIdx === null) return;
      
      const slot = slots[previewSlotIdx];
      
      // Set generating/loading state
      setSlots(prev => prev.map((s, i) => {
          if (i !== previewSlotIdx) return s;
          if (previewContext.type === 'slide') {
              const newSlides = [...s.slides];
              if (newSlides[previewContext.index]) {
                  newSlides[previewContext.index] = { ...newSlides[previewContext.index], generating: true };
              }
              return { ...s, slides: newSlides };
          } else {
              const newTileGenerating = [...(s.tileGenerating || [])];
              newTileGenerating[previewContext.index] = true;
              return { ...s, tileGenerating: newTileGenerating };
          }
      }));
      setShowMagicEdit(false); // Close modal
      setIsMagicEditing(true);

      try {
          const res = await editConceptImage(previewUrl, maskBase64 || '', instruction, product);
          
          // Update URL
           setSlots(prev => prev.map((s, i) => {
              if (i !== previewSlotIdx) return s;
              if (previewContext.type === 'slide') {
                  const newSlides = [...s.slides];
                  if (newSlides[previewContext.index]) {
                      newSlides[previewContext.index] = { ...newSlides[previewContext.index], url: res.url, generating: false };
                  }
                  return { ...s, slides: newSlides };
              } else {
                  const newTiles = [...(s.tiles || [])];
                  newTiles[previewContext.index] = res.url;
                  const newTileGenerating = [...(s.tileGenerating || [])];
                  newTileGenerating[previewContext.index] = false;
                  return { ...s, tiles: newTiles, tileGenerating: newTileGenerating };
              }
          }));
          
          // Update preview if it's still open
          if (previewSlotIdx === slot.slides.findIndex(sl => sl.url === previewUrl) || (previewContext.type === 'tile' && slot.tiles && slot.tiles[previewContext.index] === previewUrl)) {
              setPreviewUrl(res.url);
          }
      } catch (err) {
          console.error("Magic edit failed", err);
           setSlots(prev => prev.map((s, i) => {
              if (i !== previewSlotIdx) return s;
              if (previewContext.type === 'slide') {
                  const newSlides = [...s.slides];
                  if (newSlides[previewContext.index]) {
                      newSlides[previewContext.index] = { ...newSlides[previewContext.index], generating: false };
                  }
                  return { ...s, slides: newSlides };
              } else {
                  const newTileGenerating = [...(s.tileGenerating || [])];
                  newTileGenerating[previewContext.index] = false;
                  return { ...s, tileGenerating: newTileGenerating };
              }
          }));
      } finally {
          setIsMagicEditing(false);
      }
  };

  const setTemplate = (slotIndex: number, templateId: string) => {
    setSlots(prev => prev.map((s, i) => (i === slotIndex ? { ...s, templateId } : s)));
  };

  const navPrev = (slotIndex: number) => {
    const s = slots[slotIndex];
    if (s.cursor > 0) setSlots(prev => prev.map((x, i) => (i === slotIndex ? { ...x, cursor: x.cursor - 1 } : x)));
  };
  const navNext = (slotIndex: number) => {
    const s = slots[slotIndex];
    if (s.cursor < s.slides.length - 1) setSlots(prev => prev.map((x, i) => (i === slotIndex ? { ...x, cursor: x.cursor + 1 } : x)));
  };

  const toggleMobileView = (slotId: string) => {
    setMobileViewSlots(prev => ({ ...prev, [slotId]: !prev[slotId] }));
  };

  const handleGenerateMobile = async (slotIndex: number) => {
    const slot = slots[slotIndex];
    const slide = slot.slides[slot.cursor];
    
    setSlots(prev => prev.map((s, i) => {
      if (i !== slotIndex) return s;
      const newSlides = [...s.slides];
      newSlides[s.cursor] = { ...newSlides[s.cursor], mobileGenerating: true };
      return { ...s, slides: newSlides };
    }));

    try {
      const concept = buildConcept(slot);
      const desktopUrl = slide.url;
      const newRefImages = desktopUrl ? [{
          id: 'desktop-ref',
          url: desktopUrl,
          description: '@Base Desktop Reference'
      }] : product.referenceImages;

      const overrideProduct = { 
        ...product, 
        aspectRatio: '4:3' as any,
        referenceImages: newRefImages,
        styleReferenceImage: desktopUrl || product.styleReferenceImage
      }; 

      const baseDesc = concept.visualDescription || '';
      const mobileDesc = `
Based on the provided desktop reference image, generate a mobile version.
Task: Seamlessly adapt the ultra-wide aspect ratio to a standard 4:3 aspect ratio, while maintaining strict visual consistency.
Requirements:
1. Subject Consistency: Keep the core product exactly the same (angle, lighting, color) as the reference.
2. Recomposition: Crop the excess background on the left and right, and center the product.
3. Proportions: The product's height proportion in the frame should be larger than in the desktop version to ensure visibility on mobile.
4. Background: Keep the same environmental material, but adapt it into the narrower 4:3 frame, without stretching or distortion.
Original Concept: ${baseDesc}
`;
      const mobileConcept = { ...concept, visualDescription: mobileDesc };

      const res = await generateConceptImage(mobileConcept, overrideProduct, undefined);
      const mobileUrl = await makeFixedPreview(res.url, 600, 450);

      setSlots(prev => prev.map((s, i) => {
        if (i !== slotIndex) return s;
        const newSlides = [...s.slides];
        newSlides[s.cursor] = { ...newSlides[s.cursor], mobileGenerating: false, mobileUrl };
        return { ...s, slides: newSlides };
      }));
    } catch (err) {
      console.error('Mobile generation failed', err);
      setSlots(prev => prev.map((s, i) => {
        if (i !== slotIndex) return s;
        const newSlides = [...s.slides];
        newSlides[s.cursor] = { ...newSlides[s.cursor], mobileGenerating: false };
        return { ...s, slides: newSlides };
      }));
    }
  };

  const makeCropPreview = async (url: string, offsetPct?: number) => {
    const effectiveOffset = offsetPct !== undefined ? offsetPct : cropOffset;
    return new Promise<string>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const W = img.naturalWidth || img.width;
        const H = img.naturalHeight || img.height;
        const targetW = 1464;
        const targetH = 600;
        let cropW = W;
        let cropH = Math.floor(cropW * targetH / targetW);
        if (cropH > H) {
          cropH = H;
          cropW = Math.floor(cropH * targetW / targetH);
        }
        const maxY = H - cropH;
        const y = Math.floor((effectiveOffset / 100) * maxY);
        const x = Math.floor((W - cropW) / 2);
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('no ctx'));
        ctx.drawImage(img, x, y, cropW, cropH, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', 0.92));
      };
      img.onerror = () => reject(new Error('load failed'));
      img.src = url;
    });
  };
  const makeFixedPreview = async (url: string, targetW: number, targetH: number) => {
    return new Promise<string>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const W = img.naturalWidth || img.width;
        const H = img.naturalHeight || img.height;
        let cropW = W;
        let cropH = Math.floor(cropW * targetH / targetW);
        if (cropH > H) {
          cropH = H;
          cropW = Math.floor(cropH * targetW / targetH);
        }
        const maxY = H - cropH;
        const y = Math.floor((cropOffset / 100) * maxY);
        const x = Math.floor((W - cropW) / 2);
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('no ctx'));
        ctx.drawImage(img, x, y, cropW, cropH, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', 0.92));
      };
      img.onerror = () => reject(new Error('load failed'));
      img.src = url;
    });
  };

  const openCrop = async (slotIdx: number) => {
    const s = slots[slotIdx];
    const idx = s.cursor;
    const u = s.slides[idx]?.url;
    if (!u) return;
    setCropSlotIdx(slotIdx);
    setCropSlideIdx(idx);
    const p = await makeCropPreview(u);
    setCropPreview(p);
  };

  const updateCropOffset = async (val: number) => {
    setCropOffset(val);
    if (cropSlotIdx === null || cropSlideIdx === null) return;
    const u = slots[cropSlotIdx].slides[cropSlideIdx]?.url;
    if (!u) return;
    const p = await makeCropPreview(u);
    setCropPreview(p);
  };

  const applyCrop = async () => {
    if (cropSlotIdx === null || cropSlideIdx === null) return;
    const u = slots[cropSlotIdx].slides[cropSlideIdx]?.url;
    if (!u) return;
    const p = await makeCropPreview(u);
    setSlots(prev =>
      prev.map((s, i) =>
        i === cropSlotIdx ? { ...s, slides: [...s.slides, { url: p }], cursor: s.slides.length } : s
      )
    );
    setCropPreview(null);
    setCropSlotIdx(null);
    setCropSlideIdx(null);
  };

  return (
    <div className="space-y-6">
      <div
        className="flex items-center justify-between border-b border-white/5 pb-4 mb-5 select-none cursor-pointer"
        onClick={() => setCollapsed(prev => !prev)}
      >
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shadow-lg transition-all duration-300 bg-indigo-500 text-white ${collapsed ? 'opacity-80 scale-90' : 'scale-100'}`}>07</div>
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Rocket size={16} className="opacity-80" />
            A+页面构建引擎 (PAGE BUILDER ENGINE)
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleAutoGenerateAPlus}
            disabled={autoBusy}
            className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold uppercase tracking-wider transition-all active:scale-[0.98] ${
              autoBusy
                ? 'bg-white/5 text-slate-500 border-white/10 cursor-not-allowed'
                : 'bg-indigo-600/80 hover:bg-indigo-600 text-white border-indigo-500/30'
            }`}
            title="自动编排并批量生成高级A+图片"
          >
            {autoBusy ? '生成中...' : '一键高级A+'}
          </button>
          <div className={`p-1.5 rounded-full bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white transition-all duration-300 ${collapsed ? 'rotate-180' : 'rotate-0'}`}>
            <ChevronUp size={16} />
          </div>
        </div>
      </div>
      {!collapsed && (
        <div className="flex flex-col">
          {slots.map((slot, idx) => (
            <React.Fragment key={slot.id}>
            <div id={slot.id} className="py-0">
              <div className="flex items-stretch gap-4">
                <div className="flex-1">
                  <div className={`group aspect-[1464/600] rounded-xl border border-white/10 ${slot.whiteBg || busyId === slot.id || (slot.slides[slot.cursor]?.url || (slot.tiles && slot.tiles.some(t => !!t))) ? 'bg-white' : 'bg-black/30'} flex items-center justify-center overflow-hidden relative`}>
                    <div className="absolute top-3 left-3 z-30 flex flex-col gap-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleGenerateSlide(idx); }}
                        disabled={!slot.templateId || busyId === slot.id}
                        className={`p-2 rounded-xl backdrop-blur-md border transition-all shadow-lg active:scale-95 bg-white/5 text-slate-400 border-white/10 ${
                          !slot.templateId || busyId === slot.id
                            ? 'cursor-not-allowed'
                            : 'hover:bg-indigo-600 hover:text-white hover:border-indigo-500/30 hover:shadow-indigo-900/30'
                        }`}
                      >
                        {busyId === slot.id ? <Loader2 size={18} className="animate-spin" /> : <Zap size={18} className="fill-white" />}
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleAddEmptySlide(idx); }}
                        className="p-2 rounded-xl backdrop-blur-md border transition-all shadow-lg active:scale-95 bg-white/5 text-slate-400 border-white/10 hover:bg-indigo-600 hover:text-white"
                        title="新增空轮播"
                      >
                        <Plus size={18} strokeWidth={3} />
                      </button>
                      {slot.templateId === 'background-text' && (
                        <button
                          onClick={(e) => { e.stopPropagation(); toggleBannerColor(idx); }}
                          className="p-2 rounded-xl backdrop-blur-md border transition-all shadow-lg active:scale-95 bg-white/5 text-slate-400 border-white/10 hover:bg-indigo-600 hover:text-white"
                          title="切换黑/白框"
                        >
                          <Palette size={18} />
                        </button>
                      )}
                      {slot.templateId !== 'quad-images-text' && slot.templateId !== 'dual-images-text' && (
                        <>
                          {(slot.templateId === 'background-text' || slot.templateId === 'full-image') && (
                            <button
                              onClick={(e) => { e.stopPropagation(); toggleMobileView(slot.id); }}
                              className={`p-2 rounded-xl backdrop-blur-md border transition-all shadow-lg active:scale-95 bg-white/5 text-slate-400 border-white/10 ${
                                mobileViewSlots[slot.id] ? 'bg-indigo-600 text-white' : 'hover:bg-indigo-600 hover:text-white'
                              }`}
                              title={mobileViewSlots[slot.id] ? "切换回桌面版" : "切换至手机版 (600x450)"}
                            >
                              {mobileViewSlots[slot.id] ? <Monitor size={18} /> : <Smartphone size={18} />}
                            </button>
                          )}
                          <button
                            onClick={(e) => { e.stopPropagation(); handlePreviewCurrent(idx); }}
                            disabled={!slot.slides[slot.cursor]?.url}
                            className={`p-2 rounded-xl backdrop-blur-md border transition-all shadow-lg active:scale-95 bg-white/5 text-slate-400 border-white/10 ${
                              slot.slides[slot.cursor]?.url
                                ? 'hover:bg-indigo-600 hover:text-white'
                                : 'cursor-not-allowed opacity-50'
                            }`}
                            title="预览"
                          >
                            <Eye size={18} />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDownloadCurrent(idx); }}
                            disabled={!slot.slides[slot.cursor]?.url}
                            className={`p-2 rounded-xl backdrop-blur-md border transition-all shadow-lg active:scale-95 bg-white/5 text-slate-400 border-white/10 ${
                              slot.slides[slot.cursor]?.url
                                ? 'hover:bg-indigo-600 hover:text-white'
                                : 'cursor-not-allowed opacity-50'
                            }`}
                            title="下载当前轮播"
                          >
                            <Download size={18} />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); toggleOverlaySide(idx); }}
                            className="p-2 rounded-xl backdrop-blur-md border transition-all shadow-lg active:scale-95 bg-white/5 text-slate-400 border-white/10 hover:bg-indigo-600 hover:text-white"
                            title="左右镜像文本框"
                          >
                            <span className="text-[12px] font-bold">↔</span>
                          </button>
                        </>
                      )}
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDeleteCurrentSlide(idx); }}
                        className="p-2 rounded-xl backdrop-blur-md border transition-all shadow-lg active:scale-95 bg-white/5 text-slate-400 border-white/10 hover:bg-indigo-600 hover:text-white"
                        title="删除当前轮播"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                    {slot.templateId === 'quad-images-text' || slot.templateId === 'dual-images-text' ? (
                      <div className={`absolute inset-0 overflow-hidden ${slot.whiteBg || (slot.tiles && slot.tiles.some(t => !!t)) ? 'bg-white' : 'bg-slate-900'}`}>
                        <div className="w-[1464px] max-w-full h-full mx-auto flex items-center justify-center">
                          <div className="flex gap-[42px] translate-y-[-20px]">
                            {(() => {
                              const isQuad = slot.templateId === 'quad-images-text';
                              const indices = isQuad ? [0, 1, 2, 3] : [0, 1];
                              const width = isQuad ? 300 : 650;
                              const height = isQuad ? 225 : 350;
                              return indices.map((ti) => {
                                const tileUrl = slot.tiles?.[ti] || null;
                                const isGen = slot.tileGenerating?.[ti];
                                return (
                                  <div key={ti} className={`relative rounded-lg overflow-hidden border border-slate-200 ${slot.whiteBg || (slot.tiles && slot.tiles.some(t => !!t)) ? 'bg-white' : 'bg-slate-800'}`} style={{ width: `${width}px`, height: `${height}px` }}>
                                    {tileUrl ? (
                                      <img src={tileUrl} className="w-full h-full object-contain" alt={`tile-${ti + 1}`} />
                                    ) : isGen ? (
                                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                                        <Loader2 size={20} className="animate-spin" />
                                        <span className="ml-2 text-[11px]">正在生成</span>
                                      </div>
                                    ) : (
                                      <div className="w-full h-full flex items-center justify-center text-slate-300 text-[11px]">{width}×{height}</div>
                                    )}
                                    <div className="absolute top-2 right-2 flex items-center gap-1">
                                      <button
                                        onClick={(e) => { e.stopPropagation(); regenerateTile(idx, ti); }}
                                        disabled={busyId === slot.id}
                                        className={`p-1 rounded-lg border text-slate-500 bg-white/70 hover:bg-indigo-600 hover:text-white transition ${busyId === slot.id ? 'cursor-not-allowed opacity-50' : ''}`}
                                        title="重新生成此图"
                                      >
                                        {isGen ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
                                      </button>
                                      <button
                                        onClick={(e) => { e.stopPropagation(); handlePreviewTile(idx, ti); }}
                                        disabled={!tileUrl}
                                        className={`p-1 rounded-lg border text-slate-500 bg-white/70 hover:bg-indigo-600 hover:text-white transition ${tileUrl ? '' : 'cursor-not-allowed opacity-50'}`}
                                        title="预览此图"
                                      >
                                        <Eye size={14} />
                                      </button>
                                      <button
                                        onClick={(e) => { e.stopPropagation(); handleDownloadTile(idx, ti); }}
                                        disabled={!tileUrl}
                                        className={`p-1 rounded-lg border text-slate-500 bg-white/70 hover:bg-indigo-600 hover:text-white transition ${tileUrl ? '' : 'cursor-not-allowed opacity-50'}`}
                                        title="下载此图"
                                      >
                                        <Download size={14} />
                                      </button>
                                    </div>
                                  </div>
                                );
                              });
                            })()}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <>
                        {(() => {
                          const current = slot.slides[slot.cursor];
                          const isSingleTextPreset = slot.templateId === 'single-image-text';

                          if (mobileViewSlots[slot.id]) {
                             if (current?.mobileUrl) {
                               return (
                                   <div className="flex items-center justify-center w-full h-full bg-black/50 backdrop-blur-sm z-20">
                                       <div className="relative shadow-2xl rounded-lg overflow-hidden border border-white/20" style={{ width: '600px', height: '450px' }}>
                                           <img src={current.mobileUrl} className="w-full h-full object-cover" />
                                            <div className="absolute top-2 right-2 flex gap-2">
                                                <button 
                                                    onClick={(e) => {e.stopPropagation(); handleGenerateMobile(idx);}}
                                                    className="p-1.5 bg-black/50 hover:bg-indigo-600 rounded text-white backdrop-blur-md"
                                                    title="重新生成手机版"
                                                >
                                                    <Zap size={14}/>
                                                </button>
                                                <a 
                                                    href={current.mobileUrl} 
                                                    download={`aplus_mobile_${slot.id}_${Date.now()}.jpg`}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="p-1.5 bg-black/50 hover:bg-indigo-600 rounded text-white backdrop-blur-md"
                                                    title="下载手机版"
                                                >
                                                    <Download size={14}/>
                                                </a>
                                            </div>
                                       </div>
                                   </div>
                               );
                             }
                             if (current?.mobileGenerating) {
                                return (
                                  <div className="flex items-center justify-center w-full h-full bg-black/50 backdrop-blur-sm z-20">
                                    <div className="flex flex-col items-center gap-2 text-slate-400">
                                      <Loader2 size={24} className="animate-spin" />
                                      <span className="text-xs">正在生成手机版...</span>
                                    </div>
                                  </div>
                                );
                             }
                             return (
                                <div className="flex items-center justify-center w-full h-full bg-black/50 backdrop-blur-sm z-20">
                                    <div className="flex flex-col items-center gap-3 p-6 rounded-xl border border-dashed border-white/20 bg-white/5">
                                        <div className="text-slate-400 text-sm">暂无手机版适配图 (600x450)</div>
                                        <button 
                                            onClick={(e) => {e.stopPropagation(); handleGenerateMobile(idx);}}
                                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm flex items-center gap-2 transition-all"
                                        >
                                            <Zap size={16} />
                                            生成手机版
                                        </button>
                                    </div>
                                </div>
                             );
                          }

                          if (current?.url) {
                            if (isSingleTextPreset) {
                              const redBoxWidthPct = (800 / 1464) * 100;
                              return (
                                <div
                                  className={`absolute inset-y-0 flex items-center ${slot.overlaySide === 'left' ? 'right-0 justify-end' : 'left-0 justify-start'}`}
                                  style={{ width: `${redBoxWidthPct}%` }}
                                >
                                  <img src={current.url} className="w-full h-full object-cover rounded-lg" />
                                </div>
                              );
                            }
                            return <img src={current.url} className="w-full h-full object-cover" />;
                          }
                          if (current?.generating) {
                            return (
                              <div className="flex items-center gap-2 text-slate-400">
                                <Loader2 size={16} className="animate-spin" />
                                <span className="text-[11px]">正在生成</span>
                              </div>
                            );
                          }
                          return (
                            <div className="hidden" />
                          );
                        })()}
                        <div className="absolute bottom-2 right-2 flex items-center gap-2 bg-black/40 rounded-lg px-2 py-1 backdrop-blur">
                          <div className="text-[10px] font-bold text-white">{slot.cursor + 1}/{slot.slides.length}</div>
                          <button onClick={() => navPrev(idx)} className="p-1 rounded-lg bg-white/10 text-white"><ChevronLeft size={14} /></button>
                          <button onClick={() => navNext(idx)} className="p-1 rounded-lg bg-white/10 text-white"><ChevronRight size={14} /></button>
                        </div>
                      </>
                    )}
                    {(() => {
                      const cfg = PRESET_TEMPLATES.find(t => t.id === slot.templateId)?.overlay || PRESET_TEMPLATES[0].overlay;
                      const effectivePos = slot.templateId === 'single-image-text' ? (slot.overlaySide || cfg.position) : cfg.position;
                      if (slot.templateId === 'quad-images-text' || slot.templateId === 'dual-images-text') {
                        const isQuad = slot.templateId === 'quad-images-text';
                        const textCols = isQuad ? 4 : 2;
                        const colWidth = isQuad ? 300 : 650;
                        const gap = 42;
                        
                        // Map bullets to text columns
                        const bullets = slot.copy?.bullets || [];
                        const displayData = Array.from({ length: textCols }).map((_, i) => {
                          const raw = bullets[i] || '';
                          // Try to split by colon for title/desc
                          const parts = raw.split(/[:：]/);
                          let title = `FEATURE ${i + 1}`;
                          let desc = raw;
                          if (parts.length > 1 && parts[0].length < 40) {
                            title = parts[0].trim().toUpperCase();
                            desc = parts.slice(1).join(':').trim();
                          } else if (!raw) {
                             title = 'FEATURE HEADER';
                             desc = 'Feature description placeholder text.';
                          }
                          return { title, desc };
                        });
                        
                        const mainHeadline = slot.copy?.headline || (isQuad ? 'Learn more about product features' : 'Benefits of this product');

                        return (
                            <div className="absolute inset-0 pointer-events-none">
                              <div className={`absolute ${isQuad ? 'top-[69px]' : 'top-[34px]'} left-0 right-0 flex items-center justify-center`}>
                                <h2 className={`text-[24px] font-bold uppercase ${slot.whiteBg ? 'text-[#111111]' : 'text-white'}`} style={{ fontFamily: "'Roboto', sans-serif" }}>
                                  {mainHeadline}
                                </h2>
                              </div>
                              <div className={`absolute ${isQuad ? 'bottom-[84px]' : 'bottom-[23px]'} left-0 right-0 flex justify-center`}>
                                <div className="flex items-start" style={{ gap: `${gap}px` }}>
                                  {Array.from({ length: textCols }).map((_, i) => (
                                    <div key={i} className="flex flex-col" style={{ width: `${colWidth}px`, fontFamily: "'Lato', system-ui, sans-serif" }}>
                                      <div className={`text-[17px] font-bold uppercase mb-2 leading-[1.2] ${slot.whiteBg ? 'text-[#111111]' : 'text-white'}`}>{displayData[i].title}</div>
                                      <div className={`text-[12px] leading-[1.6] ${slot.whiteBg ? 'text-[#333333]' : 'text-slate-300'}`}>{displayData[i].desc}</div>
                                    </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        );
                      }
                      
                      const labelText = slot.role?.replace(/_/g, ' ') || 'BRAND HIGHLIGHT';
                      const headlineText = slot.copy?.headline || 'PRODUCT HEADLINE GOES HERE';
                      const paragraphText = slot.copy?.subheadline || 'Product description placeholder text. This area is perfect for explaining the key benefits and features of your product in detail.';

                      if (effectivePos === 'right') {
                        return (
                          <div className="absolute inset-0 pointer-events-none flex items-center justify-end" style={{ paddingRight: `${cfg.insetPct || 0}%` }}>
                            <div className="rounded-lg" style={{ width: `${cfg.widthPct}%`, height: `${cfg.heightPct}%` }}>
                              <div className="w-full h-full p-6 text-black flex flex-col gap-2 justify-center" style={{ fontFamily: "'Lato', system-ui, sans-serif" }}>
                                <div className="text-[11px] font-bold tracking-widest uppercase" style={{ fontFamily: "'Lato', system-ui, sans-serif" }}>{labelText}</div>
                                <div className="text-[24px] font-black leading-tight uppercase" style={{ fontFamily: "'Roboto', sans-serif" }}>{headlineText}</div>
                                <div className="text-[12px] leading-[1.6] text-slate-800" style={{ fontFamily: "'Lato', system-ui, sans-serif" }}>{paragraphText}</div>
                              </div>
                            </div>
                          </div>
                        );
                      }
                      if (effectivePos === 'left') {
                        return (
                          <div className="absolute inset-0 pointer-events-none flex items-center justify-start" style={{ paddingLeft: `${cfg.insetPct || 0}%` }}>
                            <div className="rounded-lg" style={{ width: `${cfg.widthPct}%`, height: `${cfg.heightPct}%` }}>
                              <div className="w-full h-full p-6 text-black flex flex-col gap-2 justify-center" style={{ fontFamily: "'Lato', system-ui, sans-serif" }}>
                                <div className="text-[11px] font-bold tracking-widest uppercase" style={{ fontFamily: "'Lato', system-ui, sans-serif" }}>{labelText}</div>
                                <div className="text-[24px] font-black leading-tight uppercase" style={{ fontFamily: "'Roboto', sans-serif" }}>{headlineText}</div>
                                <div className="text-[12px] leading-[1.6] text-slate-800" style={{ fontFamily: "'Lato', system-ui, sans-serif" }}>{paragraphText}</div>
                              </div>
                            </div>
                          </div>
                        );
                      }
                      return (
                        <div className="absolute inset-0 pointer-events-none">
                          {slot.templateId === 'full-image' ? null : slot.templateId === 'background-text' ? (
                            (() => {
                              const isWhite = slot.bannerColor === 'white';
                              return (
                                <div
                                  className="absolute rounded-lg"
                                  style={{
                                    width: '650px',
                                    maxWidth: '45%',
                                    top: '50%',
                                    ...(slot.overlaySide === 'left'
                                      ? { left: '60px', transform: 'translateY(-50%)' }
                                      : { right: '60px', transform: 'translateY(-50%)' }),
                                    backgroundColor: isWhite ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.75)'
                                  }}
                                >
                                  <div
                                    className="w-full h-full flex flex-col gap-3"
                                    style={{ fontFamily: "'Lato', system-ui, sans-serif", padding: '40px', textAlign: 'left', color: isWhite ? '#111827' : '#FFFFFF' }}
                                  >
                                    <div className="uppercase tracking-widest font-bold break-words" style={{ fontSize: '11px' }}>{labelText}</div>
                                    <div className="uppercase font-black break-words" style={{ fontFamily: "'Roboto', sans-serif", fontSize: '24px', lineHeight: '1.15' }}>
                                      {headlineText}
                                    </div>
                                    <div className="break-words" style={{ fontSize: '12px', lineHeight: '1.8', whiteSpace: 'normal', wordBreak: 'break-word', color: isWhite ? 'rgba(15,23,42,0.9)' : 'rgba(255,255,255,0.9)' }}>
                                      {paragraphText}
                                    </div>
                                  </div>
                                </div>
                              );
                            })()
                          ) : (
                            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                              <div className="bg-indigo-600/25 rounded-lg border border-indigo-500/50" style={{ width: `${cfg.widthPct}%`, height: `${cfg.heightPct}%` }} />
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>
                <div className="w-36 shrink-0 flex flex-col gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400">版式</label>
                    <CustomSelect
                      value={slot.templateId || ''}
                      onChange={(val) => setTemplate(idx, val)}
                      options={PRESET_TEMPLATES.map(t => ({ value: t.id, label: t.name, description: t.desc }))}
                      className="text-[11px]"
                    />
                  </div>
                </div>
              </div>
            </div>
            {idx < slots.length - 1 && (
              <div className="h-px border-t border-dashed border-white/10 opacity-30" />
            )}
            </React.Fragment>
          ))}
        </div>
      )}
      {cropPreview && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 backdrop-blur-md" onClick={() => { setCropPreview(null); setCropSlotIdx(null); setCropSlideIdx(null); }}>
          <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 w-full max-w-3xl m-4" onClick={e => e.stopPropagation()}>
            <div className="text-xs font-black text-amber-300 uppercase tracking-widest mb-3">裁切预览 1464×600</div>
            <div className="aspect-[1464/600] w-full rounded-xl overflow-hidden border border-white/10 bg-black/20 mb-4">
              <img src={cropPreview} className="w-full h-full object-cover" />
            </div>
            <div className="flex items-center gap-3 mb-4">
              <input type="range" min={0} max={100} value={cropOffset} onChange={e => updateCropOffset(parseInt(e.target.value))} className="w-full" />
              <div className="text-[11px] text-slate-400 font-bold">{cropOffset}%</div>
            </div>
            <div className="flex items-center justify-end gap-3">
              <button onClick={() => { setCropPreview(null); setCropSlotIdx(null); setCropSlideIdx(null); }} className="px-3 py-2 rounded-lg bg-white/10 text-slate-300 text-[12px] font-bold">取消</button>
              <a href={cropPreview} download="aplus-1464x600.jpg" className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-[12px] font-bold">下载裁切图</a>
              <button onClick={applyCrop} className="px-3 py-2 rounded-lg bg-amber-600 text-white text-[12px] font-bold">保存为新轮播</button>
            </div>
          </div>
        </div>
      )}
      {previewUrl && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[9999] flex flex-col bg-[#05070A]/90 backdrop-blur-2xl" onClick={() => { setPreviewUrl(null); setPreviewSlotIdx(null); setPreviewContext(null); }}>
          <div className="h-16 px-6 border-b border-white/5 flex items-center justify-between shrink-0 bg-slate-950/40 relative z-20" onClick={e => e.stopPropagation()}>
             <div className="flex items-center gap-4">
                <div className="p-2 bg-indigo-500/20 rounded-lg text-indigo-400"><Rocket size={20} /></div>
                <div><h3 className="text-sm font-bold text-white uppercase tracking-widest">模块预览 & 编辑</h3><p className="text-[10px] text-slate-500">Typography & Positioning Lab</p></div>
             </div>
             <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 px-4 py-1.5 bg-black/40 rounded-full border border-white/10 text-white shadow-inner"><span className="text-[10px] font-bold text-slate-500 uppercase">Zoom</span><span className="text-xs font-mono font-bold text-indigo-400">{Math.round(previewZoom * 100)}%</span></div>
                <div className="h-6 w-px bg-white/10"></div>
                <button className={`text-white/50 hover:text-white p-2.5 bg-white/5 hover:bg-indigo-600 rounded-xl transition-all active:scale-95 border border-white/10 ${previewContext && previewSlotIdx !== null && (slots[previewSlotIdx].tileGenerating?.some(g=>g) || slots[previewSlotIdx].slides.some(s=>s.generating)) ? 'opacity-50 cursor-not-allowed animate-pulse' : ''}`} onClick={(e) => { 
                    e.stopPropagation(); 
                    if (previewSlotIdx !== null && previewContext) {
                        if (previewContext.type === 'slide') handleGenerateSlide(previewSlotIdx);
                        else regenerateTile(previewSlotIdx, previewContext.index);
                    }
                }} title="Regenerate Image"><RefreshCw size={20} className={previewSlotIdx !== null && previewContext && ((previewContext.type === 'slide' && slots[previewSlotIdx].slides.some(s=>s.generating)) || (previewContext.type === 'tile' && slots[previewSlotIdx].tileGenerating?.[previewContext.index])) ? "animate-spin" : ""} /></button>
                {previewSlotIdx !== null && previewContext && (
                    <>
                    <button 
                        className="text-white/50 hover:text-white p-2.5 bg-white/5 hover:bg-fuchsia-600 rounded-xl transition-all active:scale-95 border border-white/10 disabled:opacity-50 disabled:cursor-wait" 
                        onClick={(e) => { 
                            e.stopPropagation(); 
                            handleUpscaleForAPlus(previewSlotIdx, previewContext);
                        }} 
                        disabled={
                            (previewContext.type === 'slide' && slots[previewSlotIdx].slides[previewContext.index]?.isUpscaling) ||
                            (previewContext.type === 'tile' && slots[previewSlotIdx].tileUpscaling?.[previewContext.index])
                        } 
                        title="4K Upscale"
                    >
                        {
                            (previewContext.type === 'slide' && slots[previewSlotIdx].slides[previewContext.index]?.isUpscaling) ||
                            (previewContext.type === 'tile' && slots[previewSlotIdx].tileUpscaling?.[previewContext.index])
                            ? <Loader2 size={20} className="animate-spin" /> : <Maximize2 size={20} />
                        }
                    </button>
                    <button 
                        className="text-white/50 hover:text-white p-2.5 bg-white/5 hover:bg-emerald-600 rounded-xl transition-all active:scale-95 border border-white/10" 
                        onClick={(e) => { 
                            e.stopPropagation(); 
                            setShowMagicEdit(true);
                        }} 
                        title="Magic Edit (Local Redraw)"
                    >
                        <Wand2 size={20} />
                    </button>
                    </>
                )}
                <button className="text-white/50 hover:text-white p-2.5 bg-white/5 hover:bg-blue-600 rounded-xl transition-all active:scale-95 border border-white/10" onClick={(e) => { e.stopPropagation(); handleDownloadComposed(); }} title="Download Composed Image"><Download size={20} /></button>
                <button className="text-white/50 hover:text-white p-2.5 bg-white/5 hover:bg-rose-600 rounded-xl transition-all active:scale-95 border border-white/10" onClick={(e) => { e.stopPropagation(); setPreviewUrl(null); setPreviewSlotIdx(null); setPreviewContext(null); }}><X size={20} /></button>
             </div>
          </div>
          
          <div className="flex-1 flex overflow-hidden">
             {/* Sidebar */}
             <div className="w-[400px] bg-slate-900/80 backdrop-blur-2xl border-r border-white/10 flex flex-col shrink-0 z-30" onClick={e => e.stopPropagation()}>
                <div className="flex-1 overflow-y-auto custom-scrollbar p-6 border-b border-white/10 min-h-[300px]">
                   {(() => {
                      if (previewSlotIdx === null) return null;
                      const slot = slots[previewSlotIdx];
                      const overlayFontSize = slot.overlayFontSize || 16;
                      const subOverlayFontSize = slot.subOverlayFontSize || 10;
                      const overlayColor = slot.overlayColor || '#ffffff';
                      const textAlignment = slot.textAlignment || 'left';
                      const overlayPosition = slot.overlayPosition || { x: 50, y: 50 };
                      const overlayTextTransform = slot.overlayTextTransform || 'none';

                      return (
                        <>
                           {/* Visual Prompt Section */}
                           <div 
                                ref={visualPromptRef}
                                className="mb-0 border-b-0 pb-0 overflow-hidden flex flex-col transition-[height] duration-75 ease-out shrink-0"
                                style={{ height: isVisualPromptOpen && visualPromptHeight !== null ? `${visualPromptHeight}px` : 'auto' }}
                            >
                                <div className={`h-full overflow-y-auto custom-scrollbar ${isVisualPromptOpen ? 'pb-6' : 'pb-0'}`}>
                                    <div 
                                        className="flex items-center justify-between mb-2 cursor-pointer hover:opacity-80 transition-opacity"
                                        onClick={() => setIsVisualPromptOpen(!isVisualPromptOpen)}
                                    >
                                        <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                            <ImageIcon size={14} /> 视觉提示 (AI VISUAL PROMPT)
                                        </h5>
                                        {isVisualPromptOpen ? <ChevronDown size={14} className="text-slate-500" /> : <ChevronRight size={14} className="text-slate-500" />}
                                    </div>
            
                                    {isVisualPromptOpen && (
                                        <div className="flex flex-col h-full mt-5 gap-5 pb-2">
                                            {/* AI Smart Modification */}
                                            <div className="bg-indigo-900/20 border border-indigo-500/20 rounded-xl p-3 shrink-0">
                                                <label className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                                                    <Sparkles size={10} /> AI 智能修饰
                                                </label>
                                                <div className="flex flex-col gap-2">
                                                    <input 
                                                        type="text" 
                                                        value={refineInstruction} 
                                                        onChange={(e) => setRefineInstruction(e.target.value)} 
                                                        placeholder="输入修改指令..." 
                                                        className="w-full bg-slate-900/50 border border-indigo-500/30 rounded-lg px-3 py-2 text-xs text-white placeholder-indigo-300/40 focus:border-indigo-400 outline-none transition-colors" 
                                                        onKeyDown={(e) => e.key === 'Enter' && handleAiRefine()} 
                                                    />
                                                    <button 
                                                        onClick={handleAiRefine} 
                                                        disabled={isRefining || !refineInstruction.trim()} 
                                                        className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2 shadow-lg active:scale-95"
                                                    >
                                                        {isRefining ? <Loader2 size={12} className="animate-spin" /> : <Wand2 size={12} />}
                                                        {isRefining ? 'Thinking...' : 'AI Modify'}
                                                    </button>
                                                </div>
                                            </div>
            
                                            {/* Chinese Translation */}
                                            <div className="flex-1 flex flex-col gap-2 min-h-[100px]">
                                                <div className="flex flex-col gap-2 shrink-0">
                                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                                        <Globe size={10} /> Chinese Translation
                                                    </label>
                                                    <div className="flex items-center justify-between gap-1">
                                                        <button 
                                                            onClick={handleManualTranslate} 
                                                            className="flex-1 text-[9px] bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 px-2 py-1 rounded border border-indigo-500/20 transition-all flex items-center justify-center gap-1"
                                                        >
                                                            {isTranslating ? <Loader2 size={10} className="animate-spin" /> : <RefreshCcw size={10} />}
                                                            Translate to EN
                                                        </button>
                                                        <button 
                                                            onClick={() => setAutoSyncCN(!autoSyncCN)} 
                                                            className={`flex-1 text-[9px] font-bold px-2 py-1 rounded border transition-all flex items-center justify-center gap-1 ${autoSyncCN ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-white/5 text-slate-500 border-white/5'}`}
                                                        >
                                                            {autoSyncCN ? <ToggleRight size={12} /> : <ToggleLeft size={12} />}
                                                            Auto-Sync EN
                                                        </button>
                                                    </div>
                                                </div>
                                                <textarea 
                                                    className="w-full flex-1 min-h-[60px] bg-black/30 border border-white/10 rounded-xl p-3 text-xs text-slate-300 outline-none focus:border-indigo-500 focus:bg-black/50 transition-all resize-none shadow-inner leading-relaxed custom-scrollbar" 
                                                    value={editedPromptCN} 
                                                    onChange={(e) => setEditedPromptCN(e.target.value)} 
                                                    placeholder="中文描述..."
                                                />
                                            </div>
            
                                            {/* English Prompt */}
                                            <div className="flex-[1.2] flex flex-col gap-2 min-h-[120px]">
                                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 shrink-0">
                                                    <ImageIcon size={10} /> English Prompt
                                                </label>
                                                <textarea 
                                                    className={`w-full flex-1 min-h-[80px] bg-black/30 border border-white/10 rounded-xl p-3 text-xs text-indigo-100 font-mono outline-none focus:border-indigo-500 focus:bg-black/50 transition-all resize-none shadow-inner leading-relaxed custom-scrollbar ${isTranslating ? 'opacity-70' : 'opacity-100'}`} 
                                                    value={editedPrompt} 
                                                    onChange={(e) => setEditedPrompt(e.target.value)} 
                                                    placeholder="English prompt..."
                                                />
                                            </div>
            
                                            {/* Save Button */}
                                            <button 
                                                onClick={() => updateCurrentSlot({ visualDescription: editedPrompt, visualDescriptionCN: editedPromptCN })}
                                                className={`w-full py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 shadow-lg active:scale-95 border shrink-0 ${
                                                    (editedPrompt?.trim() !== (slot.visualDescription?.trim() || '')) || (editedPromptCN?.trim() !== (slot.visualDescriptionCN?.trim() || ''))
                                                        ? 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-500/50 shadow-indigo-900/30'
                                                        : 'bg-white/5 hover:bg-white/10 text-slate-500 border-white/5'
                                                }`}
                                            >
                                                <Save size={12} /> 
                                                {(editedPrompt?.trim() !== (slot.visualDescription?.trim() || '')) || (editedPromptCN?.trim() !== (slot.visualDescriptionCN?.trim() || '')) 
                                                    ? 'Save Unsaved Changes' 
                                                    : 'Save Prompt Changes'}
                                            </button>
                                        </div>
                                    )}
                                </div>
                                {/* Resize Handle */}
                                <div 
                                    className={`relative h-px bg-white/10 w-full mb-6 shrink-0 ${isVisualPromptOpen ? 'cursor-row-resize group' : ''}`}
                                    onMouseDown={(e) => {
                                        if (!isVisualPromptOpen) return;
                                        e.preventDefault();
                                        if (visualPromptHeight === null && visualPromptRef.current) {
                                            setVisualPromptHeight(visualPromptRef.current.getBoundingClientRect().height);
                                        }
                                        setIsResizingPrompt(true);
                                    }}
                                >
                                    {isVisualPromptOpen && (
                                    <div className="absolute inset-x-0 -top-2 -bottom-2 z-10 bg-transparent group-hover:bg-white/5 transition-colors flex items-center justify-center">
                                        <div className={`w-8 h-1 rounded-full transition-colors ${isResizingPrompt ? 'bg-indigo-500' : 'bg-slate-600 group-hover:bg-indigo-400'}`} />
                                    </div>
                                    )}
                                </div>
                            </div>

                           {/* Typography Section */}
                           <div 
                                ref={typographyRef}
                                className="mb-0 border-b-0 pb-0 overflow-hidden flex flex-col transition-[height] duration-75 ease-out shrink-0"
                                style={{ height: isTypographyOpen && typographyHeight !== null ? `${typographyHeight}px` : 'auto' }}
                            >
                                <div className={`h-full overflow-y-auto custom-scrollbar ${isTypographyOpen ? 'pb-6' : 'pb-0'}`}>
                                    <div 
                                        className="flex items-center justify-between mb-4 cursor-pointer hover:opacity-80 transition-opacity"
                                        onClick={() => setIsTypographyOpen(!isTypographyOpen)}
                                    >
                                        <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                            <Type size={14} /> 字体选择 (Typography)
                                        </h5>
                                        {isTypographyOpen ? <ChevronDown size={14} className="text-slate-500" /> : <ChevronRight size={14} className="text-slate-500" />}
                                    </div>
            
                                    {isTypographyOpen && (
                                        <div className="space-y-6 pb-6 h-full flex flex-col">
                                            <div className="space-y-2 flex-1 flex flex-col min-h-0">
                                                <div className="flex-1 flex flex-col bg-slate-950/30 border border-white/5 rounded-xl overflow-hidden shadow-inner min-h-0">
                                                    <div className="flex h-full">
                                                        <div className="w-2/5 border-r border-white/5 overflow-y-auto custom-scrollbar bg-black/20 h-full">
                                                            <div onClick={handleSmartMatchFont} className="px-3 py-2 border-b border-indigo-500/20 bg-indigo-500/10 cursor-pointer hover:bg-indigo-500/20 transition-colors sticky top-0 z-10 backdrop-blur-md">
                                                                <div className="text-[10px] font-bold text-indigo-300 flex items-center gap-1.5">{isMatchingFont ? <Loader2 size={10} className="animate-spin" /> : <Sparkles size={10} />} 智能匹配</div>
                                                            </div>
                                                            {TYPOGRAPHY_OPTIONS.filter(f => f.id !== 'auto').map(f => (
                                                                <div key={f.id} onClick={() => updateVisuals({fontStyle: f.id})} onMouseEnter={() => setHoveredFontId(f.id)} onMouseLeave={() => setHoveredFontId(null)} className={`group relative px-3 py-2.5 cursor-pointer transition-all border-l-2 ${visuals.fontStyle === f.id ? 'bg-indigo-600/20 border-indigo-500' : 'hover:bg-white/5 border-transparent'}`}>
                                                                    <div className="text-xs font-bold leading-tight text-slate-300 group-hover:text-white">{f.name.split(' (')[0]}</div>
                                                                    <div className="text-[9px] text-slate-500 truncate mt-0.5">{f.desc.split(':')[0]}</div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                        <div className="flex-1 flex flex-col justify-center px-6 relative bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-800/40 via-slate-900/40 to-transparent">
                                                            <div className="text-center relative z-10">
                                                                {(() => { 
                                                                    const f = TYPOGRAPHY_OPTIONS.find(x => x.id === (hoveredFontId || visuals.fontStyle || 'amazon_standard')); 
                                                                    return (<> 
                                                                        <div style={{fontFamily: f?.headFamily}} className="text-2xl font-bold text-white mb-2 tracking-wide text-shadow-lg">{f?.headSample}</div> 
                                                                        <div style={{fontFamily: f?.bodyFamily}} className="text-xs text-slate-400 font-medium tracking-wide">{f?.bodySample}</div> 
                                                                    </>) 
                                                                })()}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                {/* Resize Handle */}
                                <div 
                                    className={`relative h-px bg-white/10 w-full mb-6 shrink-0 ${isTypographyOpen ? 'cursor-row-resize group' : ''}`}
                                    onMouseDown={(e) => {
                                        if (!isTypographyOpen) return;
                                        e.preventDefault();
                                        if (typographyHeight === null && typographyRef.current) {
                                            setTypographyHeight(typographyRef.current.getBoundingClientRect().height);
                                        }
                                        setIsResizingTypo(true);
                                    }}
                                >
                                    {isTypographyOpen && (
                                        <div className="absolute inset-x-0 -top-2 -bottom-2 z-10 bg-transparent group-hover:bg-white/5 transition-colors flex items-center justify-center">
                                            <div className={`w-8 h-1 rounded-full transition-colors ${isResizingTypo ? 'bg-indigo-500' : 'bg-slate-600 group-hover:bg-indigo-400'}`} />
                                        </div>
                                    )}
                                </div>
                            </div>

                           {/* Copy Angles Section */}
                           <div 
                                ref={copyAnglesRef}
                                className="mb-0 border-b-0 pb-0 overflow-hidden flex flex-col transition-[height] duration-75 ease-out shrink-0"
                                style={{ height: isCopyAnglesOpen && copyAnglesHeight !== null ? `${copyAnglesHeight}px` : 'auto' }}
                            >
                                <div className={`h-full overflow-y-auto custom-scrollbar ${isCopyAnglesOpen ? 'pb-6' : 'pb-0'}`}>
                                    <div 
                                        className="flex items-center justify-between mb-4 cursor-pointer hover:opacity-80 transition-opacity"
                                        onClick={() => setIsCopyAnglesOpen(!isCopyAnglesOpen)}
                                    >
                                        <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                            <Type size={14} /> 推荐文案 (COPY ANGLES)
                                        </h5>
                                        {isCopyAnglesOpen ? <ChevronDown size={14} className="text-slate-500" /> : <ChevronRight size={14} className="text-slate-500" />}
                                    </div>
            
                                    {isCopyAnglesOpen && (
                                        <>
                                            {slot.copyOptions?.length ? (
                                                <div className="space-y-3">
                                                    {slot.copyOptions.map((opt, idx) => {
                                                        const isSel = (slot.selectedCopyIndex || 0) === idx;
                                                        return (
                                                            <div key={idx} onClick={() => handleSelectCopy(previewSlotIdx, idx)} className={`group relative p-4 rounded-xl border cursor-pointer transition-all ease-spring hover:-translate-y-0.5 active:scale-[0.99] ${isSel ? 'bg-indigo-900/20 border-indigo-500/40 shadow-sm' : 'bg-transparent border-white/5 hover:bg-white/5'}`}>
                                                                <div className="flex items-start gap-3">
                                                                    <div className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${isSel ? 'border-indigo-400 bg-indigo-500 text-white' : 'border-slate-600 group-hover:border-slate-400'}`}>{isSel && <Check size={10} />}</div>
                                                                    <div className="flex-1 min-w-0">
                                                                        <div className="flex items-center justify-between mb-2">
                                                                            <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md ${isSel ? 'bg-indigo-500 text-white' : 'bg-white/5 text-slate-500'}`}>{opt.label}</span>
                                                                            <button 
                                                                                onClick={async (e) => { e.stopPropagation(); await handleRegenerateCopy(previewSlotIdx, idx); }} 
                                                                                disabled={regeneratingCopyIndex === idx} 
                                                                                className={`p-1 rounded hover:bg-emerald-600 hover:text-white transition-colors ${isSel ? 'text-indigo-400' : 'text-slate-600'} ${regeneratingCopyIndex === idx ? 'opacity-50 cursor-wait' : ''}`} 
                                                                                title="Regenerate Copy"
                                                                            >
                                                                                {regeneratingCopyIndex === idx ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                                                                            </button>
                                                                        </div>
                                                                        <div className="flex flex-col gap-3">
                                                                            <div className="flex-1">
                                                                                {isSel ? (
                                                                                    <div className="space-y-3">
                                                                                        <div className="space-y-2">
                                                                                            <textarea value={opt.headline} onChange={(e) => handleUpdateCopy(previewSlotIdx, idx, 'headline', e.target.value)} className="w-full bg-black/30 text-xs font-bold text-indigo-100 border border-indigo-500/30 rounded-lg px-3 py-2 focus:border-indigo-400 outline-none transition-colors resize-none h-14 leading-tight" placeholder="Headline" />
                                                                                            <textarea value={opt.subheadline} onChange={(e) => handleUpdateCopy(previewSlotIdx, idx, 'subheadline', e.target.value)} className="w-full bg-black/30 text-[10px] text-slate-300 border border-indigo-500/20 rounded-lg px-3 py-2 focus:border-indigo-400 outline-none resize-none h-12 leading-tight transition-colors" placeholder="Subheadline" />
                                                                                        </div>
                                                                                        <div className="space-y-2 pt-2 border-t border-white/5">
                                                                                            <textarea value={opt.headlineCN || ''} onChange={(e) => handleUpdateCopy(previewSlotIdx, idx, 'headlineCN', e.target.value)} className="w-full bg-black/30 text-xs font-bold text-slate-300 border border-indigo-500/30 rounded-lg px-3 py-2 focus:border-indigo-400 outline-none transition-colors resize-none h-14 leading-tight" placeholder="中文标题" />
                                                                                            <textarea value={opt.subheadlineCN || ''} onChange={(e) => handleUpdateCopy(previewSlotIdx, idx, 'subheadlineCN', e.target.value)} className="w-full bg-black/30 text-[10px] text-slate-400 border border-indigo-500/20 rounded-lg px-3 py-2 focus:border-indigo-400 outline-none resize-none h-12 leading-tight transition-colors" placeholder="中文副标题" />
                                                                                        </div>
                                                                                    </div>
                                                                                ) : (
                                                                                    <>
                                                                                        <div className="text-xs font-bold leading-tight mb-1 text-slate-300 whitespace-pre-wrap">{opt.headline}</div>
                                                                                        <div className="text-[10px] text-slate-500 truncate">{opt.subheadline}</div>
                                                                                        {(opt.headlineCN || opt.subheadlineCN) && (
                                                                                            <div className="opacity-40 border-t border-white/5 pt-2 mt-2">
                                                                                                <div className="text-[9px] text-slate-400 leading-tight mb-0.5 italic">{opt.headlineCN}</div>
                                                                                                <div className="text-[8px] text-slate-500 leading-tight">{opt.subheadlineCN}</div>
                                                                                            </div>
                                                                                        )}
                                                                                    </>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            ) : <p className="text-slate-500 text-xs italic p-4 text-center">No copy options available.</p>}
                                        </>
                                    )}
                                </div>
                                {/* Resize Handle */}
                                <div 
                                    className={`relative h-px bg-white/10 w-full mb-6 shrink-0 ${isCopyAnglesOpen ? 'cursor-row-resize group' : ''}`}
                                    onMouseDown={(e) => {
                                        if (!isCopyAnglesOpen) return;
                                        e.preventDefault();
                                        if (copyAnglesHeight === null && copyAnglesRef.current) {
                                            setCopyAnglesHeight(copyAnglesRef.current.getBoundingClientRect().height);
                                        }
                                        setIsResizingCopy(true);
                                    }}
                                >
                                    {isCopyAnglesOpen && (
                                        <div className="absolute inset-x-0 -top-2 -bottom-2 z-10 bg-transparent group-hover:bg-white/5 transition-colors flex items-center justify-center">
                                            <div className={`w-8 h-1 rounded-full transition-colors ${isResizingCopy ? 'bg-indigo-500' : 'bg-slate-600 group-hover:bg-indigo-400'}`} />
                                        </div>
                                    )}
                                </div>
                            </div>

                           {/* Layout Section */}
                           <div 
                                ref={layoutRef}
                                className="mb-0 border-b-0 pb-0 overflow-hidden flex flex-col transition-[height] duration-75 ease-out shrink-0"
                                style={{ height: isLayoutOpen && layoutHeight !== null ? `${layoutHeight}px` : 'auto' }}
                            >
                                <div className={`h-full overflow-y-auto custom-scrollbar ${isLayoutOpen ? 'pb-6' : 'pb-0'}`}>
                                    <div 
                                        className="flex items-center justify-between mb-4 cursor-pointer hover:opacity-80 transition-opacity"
                                        onClick={() => setIsLayoutOpen(!isLayoutOpen)}
                                    >
                                        <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                            <Layout size={14} /> 排版与样式 (LAYOUT & STYLE)
                                        </h5>
                                        {isLayoutOpen ? <ChevronDown size={14} className="text-slate-500" /> : <ChevronRight size={14} className="text-slate-500" />}
                                    </div>
            
                                    {isLayoutOpen && (
                                        <div className="space-y-6 pb-6">
                                            <div className="grid grid-cols-2 gap-4">
                                                {/* Anchor Selector */}
                                                <div className="space-y-2">
                                                    <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">9-Grid Anchor</span>
                                                    <div className="grid grid-cols-3 gap-1.5 p-2 bg-black/40 rounded-xl border border-white/5 shadow-inner">
                                                        {[6, 50, 94].map((yPos, rowIdx) => (
                                                            ['left', 'center', 'right'].map((align, colIdx) => {
                                                                const isActive = textAlignment === align && (
                                                                    (rowIdx === 0 && overlayPosition.y < 30) || 
                                                                    (rowIdx === 1 && overlayPosition.y >= 30 && overlayPosition.y <= 60) || 
                                                                    (rowIdx === 2 && overlayPosition.y > 60)
                                                                );
                                                                return (
                                                                    <button 
                                                                        key={`${align}-${rowIdx}`} 
                                                                        onClick={() => handleSetAlignment(align === 'left' ? 6 : align === 'center' ? 50 : 94, yPos, align as any)} 
                                                                        className={`aspect-square rounded transition-all hover:scale-110 active:scale-90 border ${isActive ? 'bg-indigo-500 border-indigo-400 shadow-lg shadow-indigo-500/30 ring-1 ring-indigo-500/20' : 'bg-white/5 border-white/5 hover:border-white/20'}`} 
                                                                    />
                                                                )
                                                            })
                                                        ))}
                                                    </div>
                                                </div>
            
                                                {/* Pos Tuning */}
                                                <div className="space-y-2">
                                                    <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Pos Tuning</span>
                                                    <div className="grid grid-cols-3 gap-1.5 p-2 bg-black/40 rounded-xl border border-white/5 shadow-inner">
                                                        <div className="aspect-square" />
                                                        <button onClick={() => handleNudge(0, -2)} className="aspect-square flex items-center justify-center rounded bg-white/5 hover:bg-white/10 active:bg-indigo-600 text-slate-400 hover:text-white transition-all"><ChevronUp size={14}/></button>
                                                        <div className="aspect-square" />
                                                        
                                                        <button onClick={() => handleNudge(-2, 0)} className="aspect-square flex items-center justify-center rounded bg-white/5 hover:bg-white/10 active:bg-indigo-600 text-slate-400 hover:text-white transition-all"><ChevronLeft size={14}/></button>
                                                        <button onClick={() => handleSetAlignment(50, 50, 'center')} className="aspect-square flex items-center justify-center rounded bg-white/5 hover:bg-indigo-500/20 text-indigo-400 hover:text-white transition-all"><Move size={12}/></button>
                                                        <button onClick={() => handleNudge(2, 0)} className="aspect-square flex items-center justify-center rounded bg-white/5 hover:bg-white/10 active:bg-indigo-600 text-slate-400 hover:text-white transition-all"><ChevronRight size={14}/></button>
                                                        
                                                        <div className="aspect-square" />
                                                        <button onClick={() => handleNudge(0, 2)} className="aspect-square flex items-center justify-center rounded bg-white/5 hover:bg-white/10 active:bg-indigo-600 text-slate-400 hover:text-white transition-all"><ChevronDown size={14}/></button>
                                                        <div className="aspect-square" />
                                                    </div>
                                                </div>
                                            </div>
            
                                            {/* Dimensions & Color Palette */}
                                            <div className="space-y-3">
                                                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Dimensions & Color Palette</span>
                                                
                                                <div className="space-y-2">
                                                    <div className="flex items-center justify-between bg-black/40 rounded-xl border border-white/10 p-1.5 shadow-inner">
                                                        <span className="px-3 text-[10px] font-black text-indigo-400 border-r border-white/5 mr-1 w-12">Title</span>
                                                        <button onClick={() => handleStyleUpdate({ overlayFontSize: Math.max(10, overlayFontSize - 2) })} className="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"><Minus size={12}/></button>
                                                        <span className="px-2 text-xs font-mono font-bold text-white min-w-[24px] text-center">{overlayFontSize}</span>
                                                        <button onClick={() => handleStyleUpdate({ overlayFontSize: Math.min(100, overlayFontSize + 2) })} className="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"><Plus size={12}/></button>
                                                    </div>
                                                    <div className="flex items-center justify-between bg-black/40 rounded-xl border border-white/10 p-1.5 shadow-inner">
                                                        <span className="px-3 text-[10px] font-black text-sky-400 border-r border-white/5 mr-1 w-12">Sub</span>
                                                        <button onClick={() => handleStyleUpdate({ subOverlayFontSize: Math.max(6, subOverlayFontSize - 1) })} className="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"><Minus size={12}/></button>
                                                        <span className="px-2 text-xs font-mono font-bold text-white min-w-[24px] text-center">{subOverlayFontSize}</span>
                                                        <button onClick={() => handleStyleUpdate({ subOverlayFontSize: Math.min(60, subOverlayFontSize + 1) })} className="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"><Plus size={12}/></button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                {/* Resize Handle */}
                                <div 
                                    className={`relative h-px bg-white/10 w-full mb-6 shrink-0 ${isLayoutOpen ? 'cursor-row-resize group' : ''}`}
                                    onMouseDown={(e) => {
                                        if (!isLayoutOpen) return;
                                        e.preventDefault();
                                        if (layoutHeight === null && layoutRef.current) {
                                            setLayoutHeight(layoutRef.current.getBoundingClientRect().height);
                                        }
                                        setIsResizingLayout(true);
                                    }}
                                >
                                    {isLayoutOpen && (
                                        <div className="absolute inset-x-0 -top-2 -bottom-2 z-10 bg-transparent group-hover:bg-white/5 transition-colors flex items-center justify-center">
                                            <div className={`w-8 h-1 rounded-full transition-colors ${isResizingLayout ? 'bg-indigo-500' : 'bg-slate-600 group-hover:bg-indigo-400'}`} />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </>
                      );
                   })()}
                </div>
             </div>
             
             {/* Canvas */}
             <div className="flex-1 relative flex items-center justify-center overflow-hidden overscroll-none bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-900 via-[#05070A] to-[#05070A]" onWheel={handlePreviewWheel} onMouseDown={handlePreviewMouseDown} onMouseMove={handlePreviewMouseMove} onMouseUp={handlePreviewMouseUp} onClick={e => e.stopPropagation()}>
                <div className="relative rounded-xl border border-white/10 overflow-hidden shadow-[0_48px_128px_-24px_rgba(0,0,0,0.8)]" style={{ transform: `translate(${previewPan.x}px, ${previewPan.y}px) scale(${previewZoom})`, transition: isPreviewPanning ? 'none' : 'transform 0.1s ease-out' }}>
                  <img src={previewUrl} className="max-w-[85vw] max-h-[85vh] object-contain pointer-events-none select-none" draggable={false} />
                  {(() => {
                      if (previewSlotIdx === null) return null;
                      // Hide text overlay if all text editing sections are collapsed
                      if (!isTypographyOpen && !isCopyAnglesOpen && !isLayoutOpen) return null;

                      const slot = slots[previewSlotIdx];
                      const currentCopy = slot.copy || { label: 'Custom', headline: '', subheadline: '' };
                      const font = TYPOGRAPHY_OPTIONS.find(t => t.id === visuals.fontStyle) || TYPOGRAPHY_OPTIONS[0];
                      // Simple transform calc
                      const x = slot.overlayPosition?.x || 50;
                      const y = slot.overlayPosition?.y || 50;
                      let transform = 'translate(-50%, -50%)';
                      if (slot.textAlignment === 'left') transform = 'translate(0, -50%)';
                      if (slot.textAlignment === 'right') transform = 'translate(-100%, -50%)';

                      return (
                          <div className="absolute z-50 pointer-events-none" style={{ left: `${x}%`, top: `${y}%`, padding: `${3}px`, maxWidth: '55%', whiteSpace: 'pre-wrap', textAlign: slot.textAlignment as any, transform }}>
                                <SmartTextOverlay copy={currentCopy} fontSettings={font} baseFontSize={slot.overlayFontSize || 16} subFontSize={slot.subOverlayFontSize || 10} baseColor={slot.overlayColor || '#ffffff'} textTransform={slot.overlayTextTransform || 'none'} alignment={slot.textAlignment || 'left'} />
                          </div>
                      );
                  })()}
                </div>
                <div className="absolute bottom-3 left-3 opacity-30 text-[9px] font-mono uppercase tracking-[0.2em] pointer-events-none">Mouse Middle-Click Drag to Pan • Scroll to Zoom</div>
             </div>
          </div>
        </div>,
        document.body
      )}

      {showMagicEdit && previewUrl && createPortal(
        <MagicEditCanvas 
            imageUrl={previewUrl}
            onConfirm={handleMagicEditConfirm}
            onCancel={() => setShowMagicEdit(false)}
            zIndex={10000}
        />,
        document.body
      )}

      {isMagicEditing && createPortal(
         <div className="fixed inset-0 z-[10001] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in">
             <div className="flex flex-col items-center gap-4 p-8 bg-slate-900 border border-indigo-500/30 rounded-2xl shadow-2xl">
                 <Loader2 size={48} className="text-indigo-500 animate-spin" />
                 <div className="text-center">
                     <h3 className="text-lg font-bold text-white mb-1">Magic Editing...</h3>
                     <p className="text-sm text-slate-400">Applying your changes with AI</p>
                 </div>
             </div>
         </div>,
         document.body
      )}
    </div>
  );
});
