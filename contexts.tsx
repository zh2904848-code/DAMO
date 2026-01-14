
import React, { createContext, useContext, useState, ReactNode } from 'react';
import { ProductInfoState, VisualSettingsState, ListingImageConcept, WebSource, FeatureItem, ProductContext } from './types';

// --- INITIAL STATES ---

export const INITIAL_PRODUCT_INFO: ProductInfoState = {
    productName: '', 
    productDimensions: '',
    parentCategory: '', 
    category: '',
    features: [
      { description: '', marketingAngle: '', emotionalValue: '', featureType: 'STANDARD' },
      { description: '', marketingAngle: '', emotionalValue: '', featureType: 'STANDARD' },
      { description: '', marketingAngle: '', emotionalValue: '', featureType: 'STANDARD' }
    ], 
    marketplace: 'US', // Default to USA
    audienceIdentity: ['商务精英 (Business Elite)'], // UPDATED: Changed to array
    audienceAge: '25-40岁 (Millennials)', 
    audienceGender: ['Female'], 
    audienceValue: [],
    includeAesthetic: false, 
    audienceAesthetic: '极简现代 (Minimalist)',
    housingType: '',
};

export const INITIAL_VISUAL_SETTINGS: VisualSettingsState = {
    sceneProps: '', 
    strategyModelPreference: 'gemini-3-pro-preview', 
    imageModelPreference: 'gemini-3-pro-image-preview', 
    targetDimension: '1600x1600', 
    imageResolution: '2K', 
    aspectRatio: '1:1',
    designInspiration: 'Behance / Dribbble (Web Design)', 
    referenceImages: [], 
    includeVisualDNA: false, 
    styleReferenceImage: undefined, 
    analyzedStyle: '', 
    referenceBrand: '',
    includeText: false, 
    fontStyle: 'auto', 
    generateFullStrategy: false,
    lifestylePriorityMode: false, // Default: Disabled
    globalImageColumnWidth: 500,
    variants: [], 
};

// --- CONTEXT DEFINITIONS ---

interface InfoContextType {
    info: ProductInfoState;
    setInfo: React.Dispatch<React.SetStateAction<ProductInfoState>>;
    updateInfo: (updates: Partial<ProductInfoState>) => void;
}

interface VisualsContextType {
    visuals: VisualSettingsState;
    setVisuals: React.Dispatch<React.SetStateAction<VisualSettingsState>>;
    updateVisuals: (updates: Partial<VisualSettingsState>) => void;
}

interface GenerationContextType {
    concepts: ListingImageConcept[];
    setConcepts: React.Dispatch<React.SetStateAction<ListingImageConcept[]>>;
    sources: WebSource[];
    setSources: React.Dispatch<React.SetStateAction<WebSource[]>>;
}

const ProductInfoContext = createContext<InfoContextType | undefined>(undefined);
const VisualSettingsContext = createContext<VisualsContextType | undefined>(undefined);
const GenerationContext = createContext<GenerationContextType | undefined>(undefined);

// --- PROVIDER ---

export const StoreProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [info, setInfo] = useState<ProductInfoState>(INITIAL_PRODUCT_INFO);
    const [visuals, setVisuals] = useState<VisualSettingsState>(INITIAL_VISUAL_SETTINGS);
    const [concepts, setConcepts] = useState<ListingImageConcept[]>([]);
    const [sources, setSources] = useState<WebSource[]>([]);

    const updateInfo = (updates: Partial<ProductInfoState>) => {
        setInfo(prev => ({ ...prev, ...updates }));
    };

    const updateVisuals = (updates: Partial<VisualSettingsState>) => {
        setVisuals(prev => ({ ...prev, ...updates }));
    };

    return (
        <ProductInfoContext.Provider value={{ info, setInfo, updateInfo }}>
            <VisualSettingsContext.Provider value={{ visuals, setVisuals, updateVisuals }}>
                <GenerationContext.Provider value={{ concepts, setConcepts, sources, setSources }}>
                    {children}
                </GenerationContext.Provider>
            </VisualSettingsContext.Provider>
        </ProductInfoContext.Provider>
    );
};

// --- HOOKS ---

export const useProductInfo = () => {
    const context = useContext(ProductInfoContext);
    if (!context) throw new Error("useProductInfo must be used within StoreProvider");
    return context;
};

export const useVisualSettings = () => {
    const context = useContext(VisualSettingsContext);
    if (!context) throw new Error("useVisualSettings must be used within StoreProvider");
    return context;
};

export const useGeneration = () => {
    const context = useContext(GenerationContext);
    if (!context) throw new Error("useGeneration must be used within StoreProvider");
    return context;
};
