
import { GoogleGenAI, GenerateContentResponse, Part } from "@google/genai";
import { ProductContext, ListingImageConcept, ImageType, WebSource, FeatureItem, LayoutTemplate, SmartLayoutData, VariantProfile, StrategyManifesto } from "../types";

// Helper to get client
const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing. Please set process.env.API_KEY.");
  }
  return new GoogleGenAI({ apiKey });
};

// Helper: Robust JSON Parser for LLM Responses
const parseJSONSafe = (text: string | undefined): any => {
  if (!text) return {};
  let clean = text.replace(/```json\s*/g, '').replace(/```/g, '').trim();
  const firstBrace = clean.indexOf('{');
  const firstBracket = clean.indexOf('[');
  let startIdx = -1;
  let endIdx = -1;
  if (firstBracket !== -1 && (firstBrace === -1 || firstBracket < firstBrace)) {
     startIdx = firstBracket;
     endIdx = clean.lastIndexOf(']');
  } else if (firstBrace !== -1) {
     startIdx = firstBrace;
     endIdx = clean.lastIndexOf('}');
  }
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    clean = clean.substring(startIdx, endIdx + 1);
  }
  clean = clean.trim();
  try {
    return JSON.parse(clean);
  } catch (e) {
    console.error("JSON Parse Failed. Raw text:", text, "Cleaned text:", clean);
    return {};
  }
};

const removeTags = (text: string | undefined): string => {
    if (!text) return '';
    return text.replace(/@[\w\u4e00-\u9fa5]+/g, '').replace(/\s+/g, ' ').trim();
};

async function retryOperation<T>(
  operation: () => Promise<T>, 
  retries = 3, 
  delay = 1000,
  signal?: AbortSignal
): Promise<T> {
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
  try {
    if (signal) {
       return await Promise.race([
          operation(),
          new Promise<T>((_, reject) => {
             const abortHandler = () => reject(new DOMException("Aborted", "AbortError"));
             signal.addEventListener('abort', abortHandler);
          })
       ]);
    }
    return await operation();
  } catch (error: any) {
    if (error.name === 'AbortError') throw error;
    if (retries <= 0) throw error;
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    console.warn(`Operation failed, retrying in ${delay}ms... (${retries} retries left)`, error);
    await new Promise(resolve => setTimeout(resolve, delay));
    return retryOperation(operation, retries - 1, delay * 2, signal);
  }
}

/**
 * 亚马逊站点人种精细化定义
 */
const getDemographicContext = (marketplace: string): string => {
  const map: Record<string, string> = {
    'US': 'Model MUST be a typical North American Caucasian or a balanced light-skinned Hispanic/Asian-American professional. Avoid over-indexing on a single minority group. Look: Western middle-class, neutral professional aesthetic.',
    'JP': 'Model MUST be native Japanese (East Asian). Avoid mixed-race looks. Aesthetic: Minimalist, polite, humble, and distinctly Japanese domestic vibe.',
    'UK': 'Model MUST be British/Western European (Caucasian). Look: Sophisticated, modern London/suburban lifestyle, understated elegance.',
    'DE': 'Model MUST be Northern/Western European (Caucasian). Look: Serious, reliable, functional, mature professional appearance.',
    'FR': 'Model MUST be French/European (Caucasian). Look: High-fashion sensibility, chic, artistic, emphasizing elegance and natural beauty.',
    'IT': 'Model MUST be Southern European (Italian/Mediterranean). Look: Stylish, passionate, high-contrast features, fashionable and warm.',
    'ES': 'Model MUST be Mediterranean (Spanish). Look: Warm, family-oriented, approachable, sun-kissed skin tones but clearly European.',
    'CA': 'Similar to US but with a slight lean towards outdoor-active Caucasian or diverse North American professional looks.',
    'MX': 'Model MUST be Hispanic/Latin American. Look: Vibrant, family-centric, warm skin tones, energetic.',
    'AU': 'Model MUST be Australian/Western (Caucasian). Look: Relaxed, sun-loving, outdoor lifestyle, healthy and active appearance.'
  };
  return map[marketplace] || 'Professional model matching the regional majority demographic of the specified marketplace.';
};

export const translateText = async (text: string, targetLang: 'en' | 'zh' = 'en'): Promise<string> => {
  if (!text || !text.trim()) return "";
  const ai = getClient();
  const model = "gemini-3-flash-preview"; 
  const prompt = `
    Role: Professional Translator for Midjourney/AI Prompts.
    Task: Translate the following text to ${targetLang === 'en' ? 'English' : 'Simplified Chinese'}.
    Constraint: Output ONLY the translated text. Do not include explanations or notes. Keep technical/visual terms accurate.
    Text: "${text}"
  `;
  try {
    const response = await retryOperation<GenerateContentResponse>(() => ai.models.generateContent({
        model,
        contents: { parts: [{ text: prompt }] }
    }));
    return response.text?.trim() || text;
  } catch (error) {
    console.error("Translation failed:", error);
    return text;
  }
};

export const refinePromptWithInstruction = async (
  currentPrompt: string, 
  instruction: string
): Promise<{ visualDescription: string, visualDescriptionCN: string }> => {
  const ai = getClient();
  const model = "gemini-3-flash-preview"; 
  const prompt = `
    Role: Senior AI Visual Prompt Engineer.
    Task: Rewrite and refine an existing image generation prompt based on a user's new instruction.
    Current Prompt: "${currentPrompt}"
    User Instruction (Modification): "${instruction}"
    [OUTPUT FORMAT - JSON STRICTLY]
    {
      "visualDescription": "The full, rewritten English prompt...",
      "visualDescriptionCN": "The Chinese translation of the rewritten prompt..."
    }
  `;
  try {
    const response = await retryOperation<GenerateContentResponse>(() => ai.models.generateContent({
      model,
      contents: { parts: [{ text: prompt }] },
      config: { responseMimeType: "application/json" }
    }));
    const data = parseJSONSafe(response.text);
    return {
        visualDescription: data.visualDescription || currentPrompt,
        visualDescriptionCN: data.visualDescriptionCN || ""
    };
  } catch (error) {
    console.error("Prompt refinement failed:", error);
    throw error;
  }
};

export const extractVisualFeatures = async (base64Image: string): Promise<{ name: string, description: string }> => {
  const ai = getClient();
  const model = "gemini-3-flash-preview"; 
  const prompt = `
    Role: Senior Amazon CMF (Color, Material, Finish) Specialist.
    Task: Analyze this product variant image.
    Identify:
    1. Color (e.g., Midnight Black, Rose Gold)
    2. Material/Texture (e.g., Matte Plastic, Brushed Aluminum, Grain Leather)
    3. Suggested Variant Name.
    
    [OUTPUT FORMAT - JSON ONLY]
    {
      "name": "Catchy Variant Name (e.g., Arctic White)",
      "description": "Short technical description (e.g., High-gloss porcelain finish with cool undertones)"
    }
  `;
  const parts: Part[] = [];
  try {
    const [header, base64Data] = base64Image.split(',');
    parts.push({ inlineData: { mimeType: header.split(':')[1].split(';')[0], data: base64Data } });
    parts.push({ text: prompt });
    const response = await retryOperation<GenerateContentResponse>(() => ai.models.generateContent({
      model,
      contents: { parts },
      config: { responseMimeType: "application/json" }
    }));
    const data = parseJSONSafe(response.text);
    return {
      name: data.name || "New Variant",
      description: data.description || "Visual attributes extracted from image"
    };
  } catch (error) {
    console.error("Feature extraction failed:", error);
    return { name: "Unknown Variant", description: "Could not analyze texture" };
  }
};

export const batchCreateVariantConcepts = async (
  originalConcepts: ListingImageConcept[],
  variantProfile: VariantProfile
): Promise<ListingImageConcept[]> => {
  const ai = getClient();
  const model = "gemini-3-flash-preview"; 
  const promptList = originalConcepts.map((c, i) => `ID: ${c.id}\nOriginal Prompt: ${c.visualDescription}`).join("\n---\n");
  const systemPrompt = `
    Role: AI Visual Director.
    Task: Rewrite prompts for a new Variant: "${variantProfile.name}".
    Description: "${variantProfile.description}"
    Instruction: Change PRODUCT attributes while keeping the Scene, Lighting, and Composition the same.
    [OUTPUT JSON]:
    [ { "id": "original_id", "newTitle": "...", "newVisualDescription": "...", "newVisualDescriptionCN": "..." } ]
  `;
  try {
    const response = await retryOperation<GenerateContentResponse>(() => ai.models.generateContent({
      model,
      contents: { parts: [{ text: systemPrompt + "\n\n[INPUT PROMPTS]:\n" + promptList }] },
      config: { responseMimeType: "application/json" }
    }));
    const results = parseJSONSafe(response.text);
    if (!Array.isArray(results)) throw new Error("Invalid batch response");
    const newConcepts: ListingImageConcept[] = [];
    originalConcepts.forEach(original => {
        const mutation = results.find((r: any) => r.id === original.id);
        if (mutation) {
            newConcepts.push({
                ...original,
                id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                variantId: variantProfile.id,
                variantRefImage: variantProfile.referenceImage,
                title: mutation.newTitle || `${original.title} - ${variantProfile.name}`,
                visualDescription: mutation.newVisualDescription,
                visualDescriptionCN: mutation.newVisualDescriptionCN,
                generatedImageUrl: undefined,
                isGeneratingImage: false,
                isRetouching: false,
                auditScore: undefined,
                auditFeedback: undefined,
                order: original.order,
            });
        }
    });
    return newConcepts;
  } catch (error) {
    console.error("Batch fork failed:", error);
    throw error;
  }
};

export const forkConceptWithVariant = async (
  originalConcept: ListingImageConcept,
  variantDescription: string
): Promise<Partial<ListingImageConcept>> => {
  const ai = getClient();
  const model = "gemini-3-flash-preview"; 
  const prompt = `
    Role: AI Prompt Engineer.
    Task: Fork concept for variant "${variantDescription}".
    Original: "${originalConcept.visualDescription}"
    [OUTPUT JSON]:
    { "title": "...", "visualDescription": "...", "visualDescriptionCN": "..." }
  `;
  try {
    const response = await retryOperation<GenerateContentResponse>(() => ai.models.generateContent({
      model,
      contents: { parts: [{ text: prompt }] },
      config: { responseMimeType: "application/json" }
    }));
    const data = parseJSONSafe(response.text);
    return {
      title: data.title,
      visualDescription: data.visualDescription,
      visualDescriptionCN: data.visualDescriptionCN,
    };
  } catch (error) {
    console.error("Forking concept failed:", error);
    throw error;
  }
};

const BASE_PHOTOGRAPHY_PROMPT = `
Masterpiece commercial product photography.
8k, studio lighting, cinematic composition.
[STRICT PRODUCT IDENTITY LOCK]: You must keep the product's color, material, and texture exactly as shown in the provided image reference. 
Do not replace the product with a generic version.
`;

// 亚马逊主图标准摄影参数 (Amazon Standard Compliance)
const AMAZON_MAIN_IMAGE_RULES = `
[AMAZON MAIN IMAGE COMPLIANCE]:
1. PURE WHITE BACKGROUND: Hex #FFFFFF (RGB 255,255,255).
2. PRODUCT ONLY: No props, no logos, no packaging, no humans.
3. NEUTRAL STUDIO LIGHTING: Soft, even studio lighting.
4. FAITHFUL TEXTURE: Maintain the 1:1 material and color representation of the provided reference image.
5. COMPOSITION: Centered, product occupies 85% of frame.
`;

const getPromptForType = (type: ImageType, contentDescription: string, productName: string, aspectRatio: string): string => {
  // 核心优化：如果包含色调词汇，强制模型忽略它们，转而使用参考图中的真实颜色
  const deHallucinatedDesc = contentDescription.replace(/(grey|gray|black|white|blue|red|green|yellow|brown|purple|orange|pink|fabric|leather|metal|plastic)\s/gi, '');

  switch (type) {
    case ImageType.MAIN:
      return `Generate a professional Amazon main hero image.
**Subject:** ${productName}
**Composition Goal:** ${deHallucinatedDesc}
${AMAZON_MAIN_IMAGE_RULES}
[CRITICAL]: IGNORE any color descriptors in the text prompt. 100% FOLLOW the color and material seen in the physical image part.`;
    
    case ImageType.LIFESTYLE:
      return `TASK: Lifestyle Shot. 
      SUBJECT: ${productName}. 
      SCENE: ${contentDescription}. 
      [STRICT IDENTITY]: Keep product color and texture 100% faithful to the reference image.`;
    case ImageType.INFOGRAPHIC:
      return `TASK: Infographic Background. SUBJECT: ${productName}. CONCEPT: ${contentDescription}. Clean background with negative space for text.`;
    case ImageType.CLOSEUP:
      return `TASK: Macro Detail. SUBJECT: ${productName}. FOCUS: ${contentDescription}. Macro lens, side lighting.`;
    default:
      return `Product: ${productName}. Scene: ${contentDescription}. Professional studio shot.`;
  }
};

export const mineSingleFeature = async (product: ProductContext, featureIndex: number): Promise<FeatureItem> => {
  const ai = getClient();
  const model = "gemini-3-flash-preview"; 
  const targetFeature = product.features[featureIndex];
  const marketplace = product.marketplace || 'US';
  
  const prompt = `
    Role: Amazon E-commerce Researcher & Market Insight Specialist.
    Market Context: Amazon ${marketplace}.
    Target Category: ${product.parentCategory} > ${product.category}.
    
    Task: Search for REAL-WORLD evidence regarding this product feature: "${targetFeature.description}".
    
    Specifically search for:
    1. Common customer complaints (Critical Reviews) on Amazon.${marketplace.toLowerCase()} for similar products.
    2. Professional review sites (The Wirecutter, RTINGS, TechRadar, etc.) mentioning this feature's importance.
    3. Community discussions (Reddit, Quora) about pain points this feature solves.
    
    [OUTPUT REQUIREMENTS]:
    - "marketingAngle": How to sell this based on real user frustrations.
    - "emotionalValue": The psychological benefit for the ${marketplace} consumer.
    - "painPointEvidence": Summarize the specific real data/quotes you found.
    
    [STRICT JSON FORMAT]:
    {
      "description": "${targetFeature.description}", 
      "marketingAngle": "...",
      "emotionalValue": "...",
      "painPointEvidence": "..."
    }
    
    IMPORTANT: Use Google Search to find actual URLs.
    Language: Simplified Chinese.
  `;

  try {
    const response = await retryOperation<GenerateContentResponse>(() => ai.models.generateContent({
      model,
      contents: { parts: [{ text: prompt }] },
      config: { 
          tools: [{ googleSearch: {} }] 
      }
    }));

    const parsedData = parseJSONSafe(response.text);
    const sources: WebSource[] = [];

    const metadata = response.candidates?.[0]?.groundingMetadata;
    if (metadata?.groundingChunks) {
      metadata.groundingChunks.forEach((chunk: any) => {
        if (chunk.web?.uri && chunk.web?.title) {
          if (!sources.find(s => s.uri === chunk.web.uri)) {
            sources.push({ uri: chunk.web.uri, title: chunk.web.title });
          }
        }
      });
    }

    return { ...parsedData, sources };
  } catch (error) {
    console.error("Error mining single feature:", error);
    throw error;
  }
};

export const analyzeImageStyle = async (base64Image: string): Promise<string> => {
  const ai = getClient();
  const model = "gemini-3-flash-preview"; 
  const prompt = `
    Role: Professional Art Director & Visual Strategist.
    Task: Analyze the Visual DNA of this reference image.
    
    Focus on extracting "Designer-grade insights":
    1. [品牌颜色]: Identify 3-5 primary hex codes.
    2. [字体风格]: Identify Primary and Support fonts.
    3. [摄影/视觉调性]: Analyze textures (e.g., metallic grain, woven fabric), lighting (e.g., high-key transparency, dramatic shadows), and spatial composition.
    
    Constraint: Provide detailed, punchy descriptors that capture the SOUL of the image.
    Output: Simplified Chinese. Provide #HEX codes for colors.
  `;
  const parts: Part[] = [];
  try {
    const [header, base64Data] = base64Image.split(',');
    parts.push({ inlineData: { mimeType: header.split(':')[1].split(';')[0], data: base64Data } });
    parts.push({ text: prompt });
    const response = await retryOperation<GenerateContentResponse>(() => ai.models.generateContent({
      model,
      contents: { parts }
    }));
    return response.text || "Style analysis failed";
  } catch (error) {
    console.error("Error analyzing image style:", error);
    throw error;
  }
};

export const analyzeBrandStyle = async (brandName: string): Promise<string> => {
  const ai = getClient();
  const model = "gemini-3-flash-preview"; 
  const prompt = `
    Role: Senior Brand Strategist.
    Task: Conduct a deep visual audit (Visual DNA) for the brand or product ASIN: "${brandName}".
    
    Requirements:
    1. [品牌颜色]: Iconic color matrix with #HEX values.
    2. [字体风格]: Marketing typography system.
    3. [摄影/视觉调性]: DEEP ANALYSIS of the visual language. Focus on material textures, lighting logic, and specific brand cues.
    
    Goal: Capture the precise "Aesthetic Ruleset" that makes this brand recognizable.
    Output: Simplified Chinese.
  `;
  try {
    const response = await retryOperation<GenerateContentResponse>(() => ai.models.generateContent({
      model,
      contents: { parts: [{ text: prompt }] },
      config: { tools: [{ googleSearch: {} }] }
    }));
    return response.text || "";
  } catch (error) {
    console.error("Error analyzing brand:", error);
    throw error;
  }
};

export const generateMoodboardImage = async (dna: string, sceneType: string, modelPreference?: string): Promise<string> => {
  const ai = getClient();
  const model = modelPreference || 'gemini-2.5-flash-image';
  
  const prompt = `
    Role: AI Art Director.
    Task: Create a visual moodboard reference for a professional Amazon designer.
    Visual DNA Base: ${dna}
    Scene Focus: ${sceneType}
    Aesthetic: High-end editorial photography. 8k resolution.
    [STRICT CONSTRAINT]: NO TEXT. NO LOGOS. NO HUMANS.
  `;

  try {
    const response = await retryOperation<GenerateContentResponse>(() => ai.models.generateContent({
      model,
      contents: { parts: [{ text: prompt }] },
      config: { imageConfig: { aspectRatio: '1:1' } }
    }));
    
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          return `data:${part.inlineData.mimeType || "image/png"};base64,${part.inlineData.data}`;
        }
      }
    }
    throw new Error("Moodboard image generation failed - No image part returned");
  } catch (error) {
    console.error("Moodboard error:", error);
    throw error;
  }
};

export const recommendSmartFont = async (product: ProductContext): Promise<string> => {
  const ai = getClient();
  const model = "gemini-3-flash-preview";
  const prompt = `Select best font style ID for: ${product.productName}, Marketplace: ${product.marketplace}. Return ID only.`;
  try {
    const response = await retryOperation<GenerateContentResponse>(() => ai.models.generateContent({
      model,
      contents: { parts: [{ text: prompt }] }
    }));
    return response.text?.trim() || "amazon_standard";
  } catch (error) {
    return "amazon_standard"; 
  }
};

export const regenerateSingleConceptStrategy = async (concept: ListingImageConcept, product: ProductContext): Promise<Partial<ListingImageConcept>> => {
  const ai = getClient();
  const model = product.strategyModelPreference || "gemini-3-pro-preview"; 
  const demographicContext = getDemographicContext(product.marketplace);
  const audienceStr = product.audienceIdentity.join(', '); 
  
  const prompt = `
    Role: Amazon Creative Director.
    Target: Amazon "${product.marketplace}".
    Task: Re-imagine strategy for "${concept.type}".

    [STRATEGIC FUSION CONTEXT]:
    - Brand DNA: ${product.analyzedStyle || 'N/A'}
    - Audience: ${audienceStr} (${product.audienceAesthetic})
    - Demographic Context: ${demographicContext}

    [STRICT RULE]: DO NOT suggest specific color names (like 'grey', 'blue') in visual descriptions. Use "same as product reference".

    [STRICT JSON FORMAT]:
    {
      "title": "Short catchy title",
      "sellingPointFocus": "详细的卖点逻辑分析...",
      "visualDescription": "Detailed AI image prompt in English. Use generic material terms. DO NOT HALUCINATE COLORS.",
      "visualDescriptionCN": "对应的中文视觉描述",
      "layoutAdvice": "布局建议...",
      "copyOptions": [
        { "label": "效益驱动", "headline": "...", "subheadline": "...", "headlineCN": "...", "subheadlineCN": "..." },
        { "label": "情感链接", "headline": "...", "subheadline": "...", "headlineCN": "...", "subheadlineCN": "..." },
        { "label": "技术规格", "headline": "...", "subheadline": "...", "headlineCN": "...", "subheadlineCN": "..." }
      ]
    }
  `;
  try {
    const response = await retryOperation<GenerateContentResponse>(() => ai.models.generateContent({
      model,
      contents: { parts: [{ text: prompt }] },
      config: { responseMimeType: "application/json" }
    }));
    return parseJSONSafe(response.text);
  } catch (error) {
    console.error("Regenerate failed:", error);
    throw error;
  }
};

export const generateListingStrategy = async (
  product: ProductContext,
  options?: { signal?: AbortSignal }
): Promise<{ concepts: ListingImageConcept[], sources: WebSource[], manifesto: StrategyManifesto, usedModel?: string }> => {
  const ai = getClient();
  const modelName = product.strategyModelPreference || "gemini-3-pro-preview";
  const demographicContext = getDemographicContext(product.marketplace);
  const audienceStr = product.audienceIdentity.join(', '); 
  
  const activeFeatures = product.features.filter(f => f.description && f.description.trim().length > 0);
  const targetCount = product.generateFullStrategy ? 7 : (1 + activeFeatures.length);
  
  const hasDNA = !!product.analyzedStyle && product.analyzedStyle.trim().length > 5;
  const dnaContext = hasDNA 
    ? `[DIMENSION 1: VISUAL DNA (THE IDENTITY)]\n${product.productName} has specific Visual DNA: ${product.analyzedStyle}.`
    : `[DIMENSION 1: VISUAL DNA (THE IDENTITY)]\nNo specific DNA provided.`;

  const lifestylePriorityContext = product.lifestylePriorityMode 
    ? `[SCENE_EXPRESSION_MODE ENABLED]: Priority for real-world LIFESTYLE scenes.`
    : `[SCENE_EXPRESSION_MODE DISABLED]: Balance between types.`;

  // 构建卖点列表供 AI 追溯
  const featureListStr = activeFeatures.map((f, i) => `Feature ${i+1}: ${f.description}`).join('\n');

  const prompt = `
    Role: Senior Amazon Visual Strategist.
    Goal: Synthesize a unified "7-Image Conversion Engine".

    ${dnaContext}
    ${lifestylePriorityContext}

    [INPUT FEATURES TO MAP]:
    ${featureListStr}

    [STRICT DEMOGRAPHIC INSTRUCTION]:
    - Marketplace: ${product.marketplace}
    - Demographic Logic: ${demographicContext}
    - IMPORTANT: When generating visual descriptions for LIFESTYLE shots, EXPLICITLY specify the model's ethnicity, age, and appearance to match the [Demographic Logic] above.

    [CRITICAL CONSTRAINT]: 
    When generating 'visualDescription' (image prompts), DO NOT mention specific colors (e.g., "grey", "silver", "black") for the product itself. 
    Instead, use terms like "the product color as shown in reference".

    TASK:
    1. Generate a "Strategy Manifesto".
    2. Generate exactly ${targetCount} Concepts. 
    3. [MAPPING RULE]: 
       - 1st Image MUST be ImageType.MAIN. For the MAIN image, map it to the "Product USP/Core Value Proposition".
       - Support images MUST identify which Feature from the [INPUT FEATURES TO MAP] it primarily represents. 
       - Put the source mapping text in the "sourceFeature" field.
    
    [STRICT JSON FORMAT]:
    {
      "manifesto": {
        "aestheticLogic": "...", "aestheticLogicCN": "...",
        "audienceHook": "...", "audienceHookCN": "...",
        "conversionStrategy": "...", "conversionStrategyCN": "...",
        "colorStrategy": "...", "colorStrategyCN": "...",
        "fontStrategy": "..."
      },
      "concepts": [
        {
          "type": "MAIN | LIFESTYLE | INFOGRAPHIC | COMPARISON | CLOSEUP | SIZE_CHART",
          "title": "...",
          "sourceFeature": "The original feature text or 'Core Product Identity' this image maps to",
          "sellingPointFocus": "详细的卖点逻辑分析...",
          "visualDescription": "Visual Idea. EXPLICITLY DESCRIBE THE HUMAN MODEL appearance based on the target marketplace demographic context. DO NOT leave it generic.",
          "visualDescriptionCN": "...",
          "layoutAdvice": "...",
          "copyOptions": [
            { "label": "效益驱动", "headline": "...", "subheadline": "...", "headlineCN": "...", "subheadlineCN": "..." },
            { "label": "情感链接", "headline": "...", "subheadline": "...", "headlineCN": "...", "subheadlineCN": "..." },
            { "label": "技术规格", "headline": "...", "subheadline": "...", "headlineCN": "...", "subheadlineCN": "..." }
          ]
        }
      ]
    }
  `;

  try {
    const response = await retryOperation<GenerateContentResponse>(
      () => ai.models.generateContent({
        model: modelName,
        contents: { parts: [{ text: prompt }] },
        config: { responseMimeType: "application/json" }
      }),
      3,
      1000,
      options?.signal
    );
    const rawJSON = parseJSONSafe(response.text);
    const conceptsList = rawJSON.concepts || [];
    const manifesto = rawJSON.manifesto || { aestheticLogic: '', audienceHook: '', conversionStrategy: '', colorStrategy: '', fontStrategy: '' };
    
    const concepts: ListingImageConcept[] = conceptsList.map((c: any, i: number) => ({
        ...c,
        id: Date.now().toString() + i,
        order: i + 1,
        includeText: product.includeText,
        visualDescriptionCN: c.visualDescriptionCN || "",
        overlayFontSize: 16,
        subOverlayFontSize: 10,
        copyOptions: c.copyOptions?.map((opt: any) => ({
            ...opt,
            label: opt.label || "侧重点",
            headline: removeTags(opt.headline),
            subheadline: removeTags(opt.subheadline)
        })) || [],
        title: removeTags(c.title || c.conceptName),
        visualDescription: c.visualDescription || c.visualIdea,
        sellingPointFocus: c.sellingPointFocus || c.reasoning || "展示核心价值",
        sourceFeature: c.sourceFeature || (i === 0 ? "核心产品力展示 (Core USP)" : "通用卖点展示")
    }));
    return { concepts, sources: [], manifesto, usedModel: modelName };
  } catch (error: any) {
    if (error.name === 'AbortError') throw error;
    if (modelName !== "gemini-3-flash-preview") {
       const fallbackProduct = { ...product, strategyModelPreference: "gemini-3-flash-preview" as any };
       return generateListingStrategy(fallbackProduct, options);
    }
    throw error;
  }
};

export const generateConceptImage = async (
  concept: ListingImageConcept,
  product: ProductContext,
  layout?: LayoutTemplate,
  options?: { signal?: AbortSignal, isHighEndRetouch?: boolean }
): Promise<{ url: string, isFallback?: boolean, usedModel?: string }> => {
  const ai = getClient();
  const modelName = product.imageModelPreference || "gemini-3-pro-image-preview";
  const demographicContext = getDemographicContext(product.marketplace);
  const audienceStr = product.audienceIdentity.join(', ');

  const parts: Part[] = [];
  
  if (product.referenceImages.length > 0) {
      const baseImage = product.referenceImages.find(img => (img.description || '').includes('@Base')) || product.referenceImages[0];
      const [header, base64] = baseImage.url.split(',');
      parts.push({ inlineData: { mimeType: header.split(':')[1].split(';')[0], data: base64 } });
  }

  const isMain = concept.type === ImageType.MAIN;

  const consistencyLock = `
[STRICT PHYSICAL IDENTITY LOCK]: 
1. The product color, texture, and material MUST be an EXACT 1:1 match of the provided image reference.
2. If the reference is cream, the output must be cream.
`;

  let styleLogic = '';
  if (isMain) {
      styleLogic = `
[AMAZON HERO MODE]: 
1. IGNORE all humans. USE standard neutral studio lighting only.
${AMAZON_MAIN_IMAGE_RULES}
`;
  } else {
      styleLogic = `
[LIFESTYLE DNA & DEMOGRAPHIC]: 
1. Inherit lighting and material texture patterns from Brand DNA: ${product.analyzedStyle || 'Standard high-end'}.
2. HUMAN REPRESENTATION: ${demographicContext}. 
3. The human model must match the professional ${product.marketplace} middle-class look. 
4. Environment must match the typical domestic/commercial setting of the ${product.marketplace} market.
`;
  }

  const fullPrompt = `
    ${getPromptForType(concept.type, concept.visualDescription, product.productName, product.aspectRatio)}
    ${consistencyLock}
    ${styleLogic}
    [STRICT NEGATIVE]: NO TEXT. NO LOGOS. NO COLOR SHIFTING.
    ${BASE_PHOTOGRAPHY_PROMPT}
  `;

  parts.push({ text: fullPrompt });

  const imageConfig: any = { aspectRatio: product.aspectRatio };
  if (modelName === 'gemini-3-pro-image-preview') {
    imageConfig.imageSize = product.imageResolution || '2K';
  }

  try {
    const response = await retryOperation<GenerateContentResponse>(
      () => ai.models.generateContent({
          model: modelName,
          contents: { parts },
          config: { imageConfig }
      }),
      3,
      1000,
      options?.signal
    );
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return { url: `data:${part.inlineData.mimeType || "image/png"};base64,${part.inlineData.data}`, usedModel: modelName };
      }
    }
    throw new Error("No image generated");
  } catch (error: any) {
    if (error.name === 'AbortError') throw error;
    if (modelName === "gemini-3-pro-image-preview") {
       const fallbackProduct = { ...product, imageModelPreference: "gemini-2.5-flash-image" as any };
       return generateConceptImage(concept, fallbackProduct, layout, options);
    }
    throw error;
  }
};

export const auditGeneratedImage = async (
  imageUrl: string, 
  concept: ListingImageConcept, 
  product: ProductContext
): Promise<{ score: number, feedback: string }> => {
  const ai = getClient();
  const model = product.strategyModelPreference.includes('pro') ? "gemini-3-pro-preview" : "gemini-3-flash-preview";
  const demographicContext = getDemographicContext(product.marketplace);
  const prompt = `Audit for Amazon ${product.marketplace}. Expected Demographic: ${demographicContext}. Assess if the model's ethnicity and scene vibe matches these expectations. JSON response with "score" and "feedback".`;
  try {
    const parts: Part[] = [];
    const [header, base64Data] = imageUrl.split(',');
    parts.push({ inlineData: { mimeType: header.split(':')[1].split(';')[0], data: base64Data } });
    parts.push({ text: prompt });
    const response = await retryOperation<GenerateContentResponse>(() => ai.models.generateContent({
      model,
      contents: { parts },
      config: { responseMimeType: "application/json" }
    }));
    return parseJSONSafe(response.text);
  } catch (error) {
    throw error;
  }
};
