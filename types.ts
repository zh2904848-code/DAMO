
export enum ImageType {
  MAIN = 'MAIN',
  LIFESTYLE = 'LIFESTYLE',
  INFOGRAPHIC = 'INFOGRAPHIC',
  COMPARISON = 'COMPARISON',
  CLOSEUP = 'CLOSEUP',
  SIZE_CHART = 'SIZE_CHART',
  VARIATION = 'VARIATION'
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
  sourceFeature?: string; // NEW: 追溯“买点翻译器”中的原始卖点
  layoutAdvice: string;
  generatedImageUrl?: string;
  isGeneratingImage?: boolean;
  isRetouching?: boolean; 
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

  isForking?: boolean;
  variantId?: string; 
  variantRefImage?: string; 
}

export interface FeatureItem {
  description: string;
  marketingAngle: string;
  emotionalValue: string;
  sources?: WebSource[];
  painPointEvidence?: string;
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
  styleReferenceImage?: string; 
  analyzedStyle?: string; 
  referenceBrand: string;
  
  aspectRatio: '1:1' | '16:9' | '9:16' | '4:3' | '3:4';
  includeText: boolean; 
  
  globalImageColumnWidth?: number;

  fontStyle: string; 

  generateFullStrategy: boolean;
  lifestylePriorityMode: boolean; // NEW: Enable scene-based storytelling for all support images
  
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

export interface ProjectHistoryItem {
  id: string;
  timestamp: number;
  name: string;
  productState: ProductContext; 
  conceptsState: ListingImageConcept[];
  manifestoState?: StrategyManifesto;
  sourcesState: WebSource[];
}

export interface LibraryAsset {
  id: string;
  url: string; 
  name: string;
  createdAt: number;
}
