
export enum ImageType {
  MAIN = 'MAIN',
  LIFESTYLE = 'LIFESTYLE',
  INFOGRAPHIC = 'INFOGRAPHIC',
  COMPARISON = 'COMPARISON',
  CLOSEUP = 'CLOSEUP',
  SIZE_CHART = 'SIZE_CHART',
  VARIATION = 'VARIATION'
}

export type APlusTemplateId =
  | 'single-image-text'
  | 'background-text'
  | 'full-image'
  | 'quad-images-text'
  | 'dual-images-text';

export type APlusSectionRole =
  | 'USP_HERO'
  | 'FEATURE_MATRIX'
  | 'USAGE_SCENARIO'
  | 'DETAIL_CRAFTSMANSHIP'
  | 'SOCIAL_PROOF'
  | 'BRAND_STORY'
  | 'BONUS';

export interface APlusPlannedImage {
  type: ImageType;
  title: string;
  visualDescription: string;
  visualDescriptionCN?: string;
  sourceFeature?: string;
}

export interface APlusSlotPlan {
  slotIndex: number;
  role: APlusSectionRole;
  templateId: APlusTemplateId;
  aspectRatio: '4:3' | '16:9';
  images: APlusPlannedImage[];
  copy?: {
    headline?: string;
    headlineCN?: string;
    subheadline?: string;
    subheadlineCN?: string;
    bullets?: string[];
    bulletsCN?: string[];
  };
}

export interface APlusManifest {
  version: 1;
  createdAt: number;
  productName: string;
  marketplace: string;
  slots: APlusSlotPlan[];
}

export interface WebSource {
  title: string;
  uri: string;
}

export interface CopyOption {
  label: string; // NEW: E.g., "Benefit", "Emotional", "Technical"
  headline: string;
  subheadline: string;
  headlineCN?: string; 
  subheadlineCN?: string; 
  bulletPoints?: string[]; 
  bulletPointsCN?: string[]; 
}

export interface SmartLayoutData {
  textColor: string;
  shadowColor: string;
  accentColor: string;
  position: { x: number; y: number };
  alignment: 'left' | 'center' | 'right';
  templateId: 'minimal' | 'tech_hud' | 'luxury_line' | 'impact_box' | 'editorial' | 'organic_badge';
  reasoning: string;
}

export interface StrategyManifesto {
  aestheticLogic: string;
  aestheticLogicCN?: string;
  audienceHook: string;
  audienceHookCN?: string;
  conversionStrategy: string;
  conversionStrategyCN?: string;
  colorStrategy: string;
  colorStrategyCN?: string;
  fontStrategy: string;
  fontStrategyCN?: string;
}

export interface AuditDimension {
  score: number;
  comment: string;
  commentCN?: string; // 中文点评
}

export interface AuditResult {
  overallScore: number;
  dimensions: {
    sellingPoint: AuditDimension; // 卖点表达
    productConsistency: AuditDimension; // 产品一致性
    brandConsistency: AuditDimension; // 品牌一致性
    userPainPoint: AuditDimension; // 用户痛点
    marketCompetitiveness: AuditDimension; // NEW: 市场竞争力/同类竞品分析
  };
  suggestion: string; // 修改意见 (英文)
  suggestionCN?: string; // 修改意见 (中文翻译)
  revisedPrompt: string; // 根据意见生成的优化Prompt (保持英文)
  sources?: WebSource[];
}

export interface ListingImageConcept {
  id: string;
  order: number;
  type: ImageType;
  title: string;
  visualDescription: string;
  visualDescriptionCN?: string; 
  aiPrompt: string; 
  textOverlay: string; 
  sellingPointFocus: string;
  sellingPointFocusCN?: string; // NEW
  sourceFeature?: string; // NEW: 追溯“买点翻译器”中的原始卖点
  layoutAdvice: string;
  layoutAdviceCN?: string; // NEW
  generatedImageUrl?: string;
  isGeneratingImage?: boolean;
  isRetouching?: boolean; 
  isUpscaling?: boolean;
  isRegeneratingStrategy?: boolean; 
  includeText?: boolean; 
  
  imageSectionWidth?: number; 
  overlayFontSize?: number; 
  subOverlayFontSize?: number; 
  overlayColor?: string; 
  overlayTextTransform?: 'uppercase' | 'none'; 
  
  textLayoutMode?: 'auto' | 'custom';
  textAlignment?: 'left' | 'center' | 'right'; 
  overlayPosition?: { x: number; y: number };

  smartLayout?: SmartLayoutData;

  copyOptions?: CopyOption[];
  selectedCopyIndex?: number;

  selectedLayoutId?: string;

  isAuditing?: boolean;
  auditFeedback?: string; 
  auditScore?: number; 
  auditResult?: AuditResult; // NEW: 结构化质检结果

  isForking?: boolean;
  variantId?: string; 
  variantRefImage?: string; 
}

export interface FeatureItem {
  description: string;
  marketingAngle: string;
  marketingAngleCN?: string;
  emotionalValue: string;
  emotionalValueCN?: string;
  sources?: WebSource[];
  painPointEvidence?: string;
  painPointEvidenceCN?: string;
  featureType?: 'STANDARD' | 'USP';
}

export interface ReferenceImage {
  id: string;
  url: string;
  description: string; 
}

export interface VariantProfile {
  id: string;
  name: string; 
  description: string; 
  referenceImage?: string; 
}

export interface ProductInfoState {
  productName: string;
  productDimensions?: string;
  parentCategory: string;
  category: string;
  features: FeatureItem[];
  
  marketplace: string; 
  audienceIdentity: string[]; // UPDATED: Changed from string to string[]
  audienceGender: string[]; 
  audienceAge: string; 
  audienceValue: string[]; 
  includeAesthetic: boolean;
  audienceAesthetic: string; 
  housingType: string;
}

export interface VisualSettingsState {
  sceneProps: string; 
  strategyModelPreference: 'gemini-3-pro-preview' | 'gemini-3-flash-preview'; 
  imageModelPreference: 'gemini-2.5-flash-image' | 'gemini-3-pro-image-preview'; 
  
  targetDimension: string; 
  imageResolution?: '1K' | '2K' | '4K'; 
  designInspiration: string; 
  
  referenceImages: ReferenceImage[]; 
  
  includeVisualDNA: boolean;
  styleReferenceImage?: string; // NEW: Mood/Style reference image (Base64)
  analyzedStyle?: string; 
  referenceBrand: string;
  
  aspectRatio: '1:1' | '16:9' | '9:16' | '4:3' | '3:4' | '1464:600';
  includeText: boolean; 
  
  globalImageColumnWidth?: number;

  fontStyle: string; 

  generateFullStrategy: boolean;
  lifestylePriorityMode: boolean; // NEW: Enable scene-based storytelling for all support images
  mainImageSceneMode?: boolean; // NEW: Enable scene-based main image (non-white background)
  
  variants: VariantProfile[];
}

export type ProductContext = ProductInfoState & VisualSettingsState;

export interface LayoutTemplate {
  id: string;
  name: string;
  description: string;
  type: ImageType;
  category: string; 
  gridConfig: string; 
  elements: { type: 'image' | 'text' | 'icon'; label: string; area: string }[];
}

export interface APlusSlide {
  url?: string;
  generating?: boolean;
  mobileUrl?: string; // 600x450
  mobileGenerating?: boolean;
  isUpscaling?: boolean;
}

export interface APlusModuleSlot {
  id: string;
  name: string;
  templateId?: string;
  slides: APlusSlide[];
  cursor: number;
  expanded: boolean;
  overlaySide?: 'left' | 'right';
  bannerColor?: 'black' | 'white';
  whiteBg?: boolean;
  tiles?: (string | null)[];
  tileGenerating?: boolean[];
  tileUpscaling?: boolean[];
  role?: string;
  visualDescription?: string;
  visualDescriptionCN?: string;
  copy?: {
    headline?: string;
    subheadline?: string;
    bullets?: string[];
  };
  
  // Visual Editing & Typography Props
  overlayFontSize?: number;
  subOverlayFontSize?: number;
  overlayColor?: string;
  overlayTextTransform?: 'uppercase' | 'none';
  textAlignment?: 'left' | 'center' | 'right';
  overlayPosition?: { x: number; y: number };
  copyOptions?: CopyOption[];
  selectedCopyIndex?: number;
}

export interface ProjectHistoryItem {
  id: string;
  timestamp: number;
  name: string;
  productState: ProductContext; 
  conceptsState: ListingImageConcept[];
  manifestoState?: StrategyManifesto;
  sourcesState: WebSource[];
  aplusState?: APlusModuleSlot[];
}

export interface LibraryAsset {
  id: string;
  url: string; 
  name: string;
  createdAt: number;
}
