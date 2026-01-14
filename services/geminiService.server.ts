import { GoogleGenAI, GenerateContentResponse, Part } from "@google/genai";
import { ImageType } from "../types";
import type { ProductContext, ListingImageConcept, WebSource, FeatureItem, LayoutTemplate, SmartLayoutData, VariantProfile, StrategyManifesto, AuditResult, APlusManifest, APlusTemplateId, APlusSectionRole, APlusSlotPlan, CopyOption } from "../types";
import { COMMENT_CYCLES } from "../constants";

// Helper to get client (SERVER ONLY)
const getClient = () => {
  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI API Key is missing. Please set process.env.GEMINI_API_KEY on the server.");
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
[PHYSICAL REALISM]: Ensure all human poses and interactions with objects are physically possible and natural. No clipping, phasing, or impossible postures (e.g., sitting *through* a sofa backrest). Gravity and solid object collisions must be respected.
[FRAMING SAFETY]: Use a wide shot composition. Ensure the ENTIRE product and ANY human subjects are FULLY visible within the frame. Leave ample margin around the subject (head, feet, product edges) to prevent accidental cropping. DO NOT cut off heads or feet.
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

const isAmazonSourceUri = (uri: string): boolean => {
  try {
    const host = new URL(uri).hostname.toLowerCase();
    if (host === 'amzn.to' || host === 'a.co') return true;
    return host.includes('amazon.');
  } catch {
    return false;
  }
};

const sanitizeAmazonWording = (raw: string): string => {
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

const getPromptForType = (type: ImageType, contentDescription: string, productName: string, aspectRatio: string): string => {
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
      return `TASK: Infographic Background. SUBJECT: ${productName}. CONCEPT: ${contentDescription}. Clean background with ample negative space. [STRICT]: DO NOT render any text, captions, labels, diagrams, or UI elements inside the image.`;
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
  
  // Determine comment cycle based on category
  const cycle = COMMENT_CYCLES[product.parentCategory] || 'Within 1 year';
  
  const prompt = `
    Role: Amazon E-commerce Researcher & Market Insight Specialist.
    Market Context: Amazon ${marketplace}.
    Target Category: ${product.parentCategory} > ${product.category}.
    Search Timeframe: ${cycle}.
    
    Task: Search for REAL-WORLD evidence regarding this product feature: "${targetFeature.description}".
    
    Specifically search for PAIN POINTS and NEGATIVE REVIEWS from:
    1. Amazon.${marketplace.toLowerCase()} (Critical Reviews, 1-3 stars)
    2. BestBuy (Product reviews; prioritize US/CA when relevant)
    3. Walmart / Target / Home Depot (Competitor reviews)
    4. YouTube (Video comments: "review", "complaint", "problem", "won't", "broke", "return")
    5. Independent Niche Sites / DTC Brands
    6. Social Media (Reddit, TikTok, Facebook Groups, Quora)

    Suggested Google Search operators (use as needed):
    - site:bestbuy.com review ${targetFeature.description}
    - site:youtube.com (review OR unboxing OR test) ${targetFeature.description}
    - "comments" site:youtube.com ${targetFeature.description}
    
    [ANALYSIS GOALS]:
    - Marketing Angle: How to position this feature as the "Hero Solution" to the specific pain points found.
    - Emotional Value: What specific frustration or anxiety does this solve? (e.g., "Fear of damage," "Embarrassment," "Fatigue").
    - Pain Point Evidence: DIRECT QUOTES or summary of specific complaints found within the [${cycle}] timeframe.
    
    [STRICT JSON FORMAT]:
    {
      "description": "${targetFeature.description}", 
      "marketingAngle": "...",
      "marketingAngleCN": "中文翻译（只翻译 marketingAngle，不新增信息）",
      "emotionalValue": "...",
      "emotionalValueCN": "中文翻译（只翻译 emotionalValue，不新增信息）",
      "painPointEvidence": "Found on [Platform]: '[Quote or Summary]'. This shows users hate [Problem].",
      "painPointEvidenceCN": "中文翻译（只翻译 painPointEvidence，不新增信息）",
      "featureType": "${targetFeature.featureType || 'STANDARD'}"
    }
    
    IMPORTANT: Use Google Search to find actual URLs.
    Language Requirements:
    - marketingAngle: English
    - marketingAngleCN: Simplified Chinese translation of marketingAngle (translation only)
    - emotionalValue: English
    - emotionalValueCN: Simplified Chinese translation of emotionalValue (translation only)
    - painPointEvidence: English only (NO Chinese mixed in)
    - painPointEvidenceCN: Simplified Chinese translation of painPointEvidence (translation only)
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

    const hasAmazonSource = sources.some(s => isAmazonSourceUri(s.uri));
    const painPointEvidenceRaw = typeof (parsedData as any)?.painPointEvidence === 'string' ? (parsedData as any).painPointEvidence : '';
    const painPointEvidenceCNRaw = typeof (parsedData as any)?.painPointEvidenceCN === 'string' ? (parsedData as any).painPointEvidenceCN : '';

    return {
      ...parsedData,
      painPointEvidence: hasAmazonSource ? painPointEvidenceRaw : sanitizeAmazonWording(painPointEvidenceRaw),
      painPointEvidenceCN: hasAmazonSource ? painPointEvidenceCNRaw : sanitizeAmazonWording(painPointEvidenceCNRaw),
      sources,
    };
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
  const detailedAudienceInfo = `
     Role: ${product.audienceIdentity.join(', ') || 'General'}
     Age: ${product.audienceAge || 'Standard'}
     Gender: ${product.audienceGender.join(', ') || 'Mixed'}
     Aesthetic Preference: ${product.audienceAesthetic || 'Standard'}
   `; 
  
  const prompt = `
    Role: Amazon Creative Director.
    Target: Amazon "${product.marketplace}".
    Task: Re-imagine strategy for "${concept.type}".

    [STRATEGIC FUSION CONTEXT]:
    - Brand DNA: ${product.analyzedStyle || 'N/A'}
    - Product Dimensions: ${product.productDimensions || 'Not Specified (Assume standard size for this category)'}
    - Demographic Context: ${demographicContext}
    - SPECIFIC AUDIENCE DETAILS:
    ${detailedAudienceInfo}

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
  
  const detailedAudienceProfile = `
    - Target Roles: ${product.audienceIdentity.join(', ') || 'General Consumers'}
    - Age Group: ${product.audienceAge || 'All Ages'}
    - Gender Focus: ${product.audienceGender.join(', ') || 'All Genders'}
    - Aesthetic Preference: ${product.audienceAesthetic || 'Standard'}
  `;
  
  const activeFeatures = product.features.filter(f => f.description && f.description.trim().length > 0);
  
  const targetCount = product.generateFullStrategy ? 7 : (1 + activeFeatures.length);
  
  const hasDNA = !!product.analyzedStyle && product.analyzedStyle.trim().length > 5;
  const dnaContext = hasDNA 
    ? `[DIMENSION 1: VISUAL DNA (THE IDENTITY)]\n${product.productName} has specific Visual DNA: ${product.analyzedStyle}.`
    : `[DIMENSION 1: VISUAL DNA (THE IDENTITY)]\nNo specific DNA provided.`;

  const lifestylePriorityContext = product.lifestylePriorityMode 
    ? `[SCENE_EXPRESSION_MODE ENABLED]: 
       1. MANDATORY: All support images (except specific technical charts) MUST be 'LIFESTYLE' shots.
       2. SCENARIO-BASED PAIN POINT RESOLUTION: Do not just show the product. Show the product *in action* solving the user's specific pain point in a realistic environment. 
       3. Visual storytelling: Use the environment and human interaction to imply the benefit.`
    : `[SCENE_EXPRESSION_MODE DISABLED]: Balance between types (LIFESTYLE, INFOGRAPHIC, CLOSEUP, etc.).`;

  const englishPrefix = (text?: string) => {
    if (!text) return '';
    const idx = text.search(/[\u4e00-\u9fff]/);
    return (idx === -1 ? text : text.slice(0, idx)).trim();
  };

  const featureListStr = activeFeatures.map((f, i) => `
    Feature ${i+1}:
    - Description: ${f.description}
    - Marketing Angle: ${(f.marketingAngleCN ? (f.marketingAngle || '') : englishPrefix(f.marketingAngle)) || ''}
    - User Pain Point: ${(f.painPointEvidenceCN ? (f.painPointEvidence || '') : englishPrefix(f.painPointEvidence)) || 'General improvement'}
    - Emotional Value: ${(f.emotionalValueCN ? (f.emotionalValue || '') : englishPrefix(f.emotionalValue)) || ''}
  `).join('\n');

  const prompt = `
    Role: Senior Amazon Visual Strategist.
    Goal: Synthesize a unified "7-Image Conversion Engine".

    ${dnaContext}
    [BRAND DNA CORRECTION FILTER]:
    You must use the "Visual DNA" above as a STRICT CONSTRAINT to correct any style inconsistencies for all LIFESTYLE/CREATIVE images.
    ALL generated images (EXCEPT ImageType.MAIN) must visually align with this DNA.
    
    [AMAZON MAIN IMAGE EXCEPTION]:
    For ImageType.MAIN, you must STRICTLY follow Amazon Technical Requirements (Pure White Background, Product Only, Neutral Lighting). 
    Do NOT apply Brand DNA mood, lighting, or environmental context to the Main Image. It must be clean, clinical, and compliant.

    [PRODUCT SPECIFICATIONS]:
    - Dimensions: ${product.productDimensions || 'Not Specified (Assume standard size for this category)'}. 
    - Scale Instruction: Use these dimensions to strictly calibrate the size of the product relative to human models and scene props. Ensure realistic proportions.

    ${lifestylePriorityContext}

    [INPUT FEATURES TO MAP (SELLING POINT TRANSLATOR RESULTS)]:
    ${featureListStr}

    [STRICT DEMOGRAPHIC INSTRUCTION]:
    - Marketplace: ${product.marketplace}
    - Demographic Logic: ${demographicContext}
    - USER DEFINED AUDIENCE PROFILE:
      ${detailedAudienceProfile}
    - IMPORTANT: When generating visual descriptions for LIFESTYLE shots, EXPLICITLY specify the model's ethnicity, age, and appearance to match BOTH the [Demographic Logic] AND the [USER DEFINED AUDIENCE PROFILE].
    - EYE CONTACT: Specify that the model is "looking at the camera" or "focused on the product" with OPEN EYES, unless the specific scenario requires closed eyes (e.g. sleeping).
    - For example, if the audience is "Young Professionals (25-34)" in "JP", describe a "Young Japanese professional in their late 20s".

    [CRITICAL CONSTRAINT]: 
    When generating 'visualDescription' (image prompts), DO NOT mention specific colors (e.g., "grey", "silver", "black") for the product itself. 
    Instead, use terms like "the product color as shown in reference".

    TASK:
    1. Generate a "Strategy Manifesto".
    2. Generate exactly ${targetCount} Concepts. 
    3. [MAPPING RULE]: 
       - 1st Image MUST be ImageType.MAIN. For the MAIN image, map it to the "Product USP/Core Value Proposition".
       - Support images MUST be mapped to specific Features from the input list.
       - **PAIN POINT RESOLUTION**: Each support image must visually demonstrate the SOLUTION to the "User Pain Point" listed in the mapped feature.
       - IF [SCENE_EXPRESSION_MODE] IS ENABLED: You MUST describe a specific interaction scenario (e.g., "User is happily doing X because the product solved Y") rather than a static display.
       - Put the source mapping text (e.g., "Solves: [Pain Point] via [Feature]") in the "sourceFeature" field.
    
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
          "sellingPointFocus": "Detailed selling point logic analysis (English)...",
          "sellingPointFocusCN": "卖点逻辑中文翻译...",
          "visualDescription": "Visual Idea. EXPLICITLY DESCRIBE THE HUMAN MODEL appearance based on the target marketplace demographic context. DO NOT leave it generic.",
          "visualDescriptionCN": "...",
          "layoutAdvice": "Layout advice (English)...",
          "layoutAdviceCN": "布局建议中文翻译...",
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

export const regenerateCopyOption = async (
  concept: ListingImageConcept,
  copyLabel: string,
  product: ProductContext,
  options?: { signal?: AbortSignal }
): Promise<CopyOption> => {
  const ai = getClient();
  const modelName = product.strategyModelPreference || "gemini-3-pro-preview";

  const prompt = `
    Role: Expert E-commerce Copywriter & Brand Strategist.
    Task: Rewrite a specific copy angle for an Amazon listing image.

    Product Context:
    - Name: ${product.productName || 'Product'}
    - Key Features: ${product.features.map(f => f.description).join('; ')}
    - Target Audience: ${product.audienceIdentity?.join(', ') || 'General'}

    Image Concept Context:
    - Title: ${concept.title || 'Untitled'}
    - Visual: ${concept.visualDescription}
    - Selling Point Focus: ${concept.sellingPointFocus}

    Target Copy Angle: "${copyLabel}"
    
    [INSTRUCTION]:
    Generate a NEW, high-converting headline and subheadline for this specific angle.
    - Headline: Punchy, benefit-driven, under 8 words.
    - Subheadline: Explanatory, persuasive, under 15 words.
    - Tone: Professional, premium, aligned with the brand.
    - Provide Chinese translations for reference.

    Output JSON Format:
    {
      "label": "${copyLabel}",
      "headline": "...",
      "subheadline": "...",
      "headlineCN": "...",
      "subheadlineCN": "..."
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
    return {
        label: copyLabel,
        headline: removeTags(rawJSON.headline),
        subheadline: removeTags(rawJSON.subheadline),
        headlineCN: rawJSON.headlineCN,
        subheadlineCN: rawJSON.subheadlineCN
    };
  } catch (error) {
    console.error("Regenerate copy failed", error);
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
  const detailedAudienceInfo = `
     Role: ${product.audienceIdentity.join(', ') || 'General'}
     Age: ${product.audienceAge || 'Standard'}
     Gender: ${product.audienceGender.join(', ') || 'Mixed'}
     Aesthetic Preference: ${product.audienceAesthetic || 'Standard'}
   `;

   const parts: Part[] = [];
  
  if (product.referenceImages.length > 0) {
      const baseImage = product.referenceImages.find(img => (img.description || '').includes('@Base')) || product.referenceImages[0];
      const [header, base64] = baseImage.url.split(',');
      parts.push({ inlineData: { mimeType: header.split(':')[1].split(';')[0], data: base64 } });
  }

  // [NEW]: Add Style Reference Image if present (Pixel-level DNA)
  if (product.styleReferenceImage) {
      const [header, base64] = product.styleReferenceImage.split(',');
      parts.push({ inlineData: { mimeType: header.split(':')[1].split(';')[0], data: base64 } });
  }

  const isMain = concept.type === ImageType.MAIN;

  const consistencyLock = `
[STRICT PHYSICAL IDENTITY LOCK]: 
1. The product color, texture, and material MUST be an EXACT 1:1 match of the FIRST provided image (Product Reference).
2. If the reference is cream, the output must be cream.
3. [SCALE & DIMENSIONS]: Product Dimensions are "${product.productDimensions || 'Standard'}". You MUST render the product at the correct scale relative to the environment and any props/humans. Do not make it unnaturally large or small.
`;

  let styleLogic = '';
  if (isMain) {
      if (product.mainImageSceneMode) {
          styleLogic = `
[AMAZON SCENE HERO MODE]:
1. [LIFESTYLE MAIN IMAGE]: This is a SCENE-BASED Main Image. Do NOT use plain white background.
2. Show the product in a realistic, high-end environment appropriate for its category.
3. [CRITICAL]: The product must still be the CLEAR HERO. It must occupy the majority of the frame and be instantly recognizable.
4. Lighting: Professional, high-contrast, premium lighting.
5. NO TEXT. NO LOGOS. NO GRAPHICS.
`;
      } else {
          styleLogic = `
[AMAZON HERO MODE]: 
1. IGNORE all humans. USE standard neutral studio lighting only.
2. [CRITICAL]: DO NOT APPLY BRAND DNA STYLES (Warmth, Mood, Filters). Keep it CLINICAL and CLEAN.
${AMAZON_MAIN_IMAGE_RULES}
`;
      }
  } else {
      const styleInstruction = product.styleReferenceImage
        ? `[PIXEL-LEVEL STYLE TRANSFER]: The SECOND image provided is a VISUAL STYLE REFERENCE. You MUST clone its lighting, color grading, film grain, and overall mood. Ignore the content of the style image, but COPY its aesthetic exactly.`
        : `[VISUAL CORRECTION]: Inherit lighting, color grading, and texture patterns strictly from Brand DNA: ${product.analyzedStyle || 'Standard high-end'}.`;

      styleLogic = `
[LIFESTYLE DNA & DEMOGRAPHIC]: 
1. ${styleInstruction}
2. HUMAN REPRESENTATION: ${demographicContext}. 
3. [SPECIFIC AUDIENCE TARGETING]:
${detailedAudienceInfo}
4. The human model must match the professional ${product.marketplace} look AND the specific Age/Gender/Role defined above.
5. [EYE CONTACT RULE - CRITICAL]: The human model MUST have OPEN EYES.
   - STRICTLY FORBIDDEN: Closed eyes, squinting, blinking, or sleeping looks.
   - EXCEPTION: Only if the prompt explicitly says "eyes closed", "sleeping", or "meditating".
6. Environment must match the typical domestic/commercial setting of the ${product.marketplace} market.

[VISUAL HIERARCHY & PRODUCT EMPHASIS]:
1. **PRODUCT AS HERO**: While maintaining the scene atmosphere, the product MUST remain the clear focal point.
2. **DEPTH OF FIELD**: Use subtle shallow depth of field (f/2.8 or f/4) to keep the product in sharp focus while slightly softening the background.
3. **LIGHTING SEPARATION**: Use dedicated rim lighting or a subtle spotlight on the product to separate it from the background and prevent it from blending in.
4. **COMPOSITION**: Ensure the product is not obscured by props or models.
`;
  }

  const isSingleImageText = (concept.title || '').includes('带文本的单张高级图片');
  const isHighEndBackgroundText = (concept.title || '').includes('包含文本的高级背景图片');
  const isQuadTile = (concept.title || '').includes('Tile ');
  const contentDesc = isSingleImageText
    ? `${concept.visualDescription} [TARGET_CANVAS: 800×600 (4:3). Compose specifically for a left-side image block. Ensure the main subject is fully visible inside a 4:3 safe area. Avoid tight framing.]`
    : isHighEndBackgroundText
      ? `${concept.visualDescription} [TARGET_CANVAS: 1464×600 (Wide Banner). Compose for an ultra-wide background with ample negative space. Keep the primary subject and visual interest biased to the left half, and preserve clean, low-detail area across the right side to accommodate a fixed text banner. Avoid tight framing; ensure key elements remain visible after horizontal crop to 1464×600.]`
      : isQuadTile
        ? `${concept.visualDescription} [STRICT: Single scene only. One cohesive photo. No collage. No grid. No multi-panel. Focus on one clear benefit or usage scenario. Compose for 4:3 safe area with clean margins. Neutral studio/editorial lighting.]`
        : concept.visualDescription;

  const shouldAllowClosedEyes = /sleep|nap|meditat|close.*eye|eye.*close/i.test(concept.visualDescription || '');
  const negativeStr = isQuadTile
    ? `[STRICT NEGATIVE]: NO TEXT. NO LOGOS. NO COLOR SHIFTING. NO COLLAGE. NO GRID. NO MULTI-PANEL. NO HUMANS. NO HANDS. PRODUCT ONLY. NO PLAIN WHITE BACKGROUND. NO STUDIO ISOLATION.`
    : `[STRICT NEGATIVE]: NO TEXT. NO LOGOS. NO COLOR SHIFTING. NO PLAIN WHITE BACKGROUND. NO STUDIO ISOLATION. IMPOSSIBLE BODY POSITIONS. CLIPPING. PHASING. BAD ANATOMY. DISTORTED LIMBS.${shouldAllowClosedEyes ? '' : ' CLOSED EYES. SLEEPING. BLINKING.'}`;

  const fullPrompt = `
    ${getPromptForType(concept.type, contentDesc, product.productName, product.aspectRatio)}
    ${consistencyLock}
    ${styleLogic}
    ${negativeStr}
    ${BASE_PHOTOGRAPHY_PROMPT}
  `;

  parts.push({ text: fullPrompt });

  const allowedAR = new Set(['1:1','16:9','9:16','4:3','3:4']);
  const ar = allowedAR.has(product.aspectRatio as any) ? product.aspectRatio : '16:9';
  const imageConfig: any = { aspectRatio: ar };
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
): Promise<AuditResult> => {
  const ai = getClient();
  const model = product.strategyModelPreference.includes('pro') ? "gemini-3-pro-preview" : "gemini-3-flash-preview";
  const demographicContext = getDemographicContext(product.marketplace);
  const audienceDetails = `
    Role: ${product.audienceIdentity.join(', ') || 'General'}
    Age: ${product.audienceAge || 'Standard'}
    Gender: ${product.audienceGender.join(', ') || 'Mixed'}
  `;

  const isMain = concept.type === ImageType.MAIN;
  const isSceneMode = isMain && product.mainImageSceneMode;

  const prompt = isMain ? `
    Role: Senior Amazon Compliance Auditor.
    Task: Audit this Amazon Main Image (Hero) for ${isSceneMode ? 'LIFESTYLE/SCENE compliance and conversion' : 'strict compliance and quality'}.
    
    [CONTEXT]
    1. PRODUCT: ${product.productName}
    2. ORIGINAL INTENT: ${concept.visualDescription}
    3. MARKETPLACE: ${product.marketplace}
    ${isSceneMode ? '4. MODE: SCENE-BASED MAIN IMAGE (White background NOT required).' : ''}

    [REAL-TIME BENCHMARKING]:
    Use Google Search to look up "Best Sellers in ${product.category} on Amazon ${product.marketplace}".
    Visually compare the provided image against the current visual trends of the TOP 5 results.

    [AUDIT DIMENSIONS - AMAZON MAIN IMAGE]
    1. **${isSceneMode ? 'Scene Relevance & Quality' : 'Compliance (White BG)'}**: ${isSceneMode ? 'Does the scene look realistic and high-end? Does it enhance the product appeal?' : 'Is the background PURE WHITE (RGB 255,255,255)? Are there any unauthorized props, text, or watermarks?'}
    2. **Product Clarity**: Is the product in sharp focus? Is the lighting neutral and professional?
    3. **Composition (85% Rule)**: Does the product occupy ~85% of the frame? Is it centered?
    4. **Visual Appeal**: Does it look like a high-converting "Hero Shot"? ${isSceneMode ? '(Check for lifestyle appeal and storytelling).' : '(Ignore Brand DNA mood - look for clean, clinical perfection).'}
    5. **Market Competitiveness**: [REAL-TIME CHECK] Compared to the ACTUAL Best Sellers you found in search, does this image stand out? (e.g., Better angle, clearer details, more premium look).

    [SCORING RUBRIC]
    10: Perfect execution, top-tier commercial quality. No flaws.
    8-9: Excellent, minor nitpicks (e.g., slight lighting issue).
    6-7: Acceptable but average. Lacks "wow" factor or has one noticeable flaw.
    4-5: Below average. Noticeable flaws in composition or realism.
    1-3: Unusable. Broken, non-compliant, or hallucinations.

    [OUTPUT REQUIREMENT]
    Return a strict JSON object (NO markdown formatting):
    {
      "overallScore": number (1-10),
      "dimensions": {
        "sellingPoint": { "score": number (1-10), "comment": "Evaluate ${isSceneMode ? 'Scene Quality' : 'Compliance (White BG)'}...", "commentCN": "..." },
        "productConsistency": { "score": number (1-10), "comment": "Evaluate Clarity & Lighting...", "commentCN": "清晰度与光影..." },
        "brandConsistency": { "score": number (1-10), "comment": "Evaluate Composition (85% Fill)...", "commentCN": "构图占比(85%)..." },
        "userPainPoint": { "score": number (1-10), "comment": "Evaluate Overall Professional Appeal...", "commentCN": "整体专业度..." },
        "marketCompetitiveness": { "score": number (1-10), "comment": "Compare with SEARCHED REAL-WORLD COMPETITORS. Why is this better/worse?", "commentCN": "与实时搜索到的竞品对比分析..." }
      },
      "suggestion": "Concrete, actionable modification advice to fix compliance or quality issues. (English)",
      "suggestionCN": "Chinese translation of the suggestion.",
      "revisedPrompt": "A fully rewritten, optimized AI image prompt that strictly enforces Amazon Main Image rules ${isSceneMode ? '(Scene Based, High End)' : '(White BG, Studio Light)'}. MUST BE IN ENGLISH. [CRITICAL]: Keep the original prompt structure but tweak it to fix the specific issues. Do NOT rewrite entirely."
    }
  ` : `
    Role: Senior Amazon Visual Conversion Auditor.
    Task: deeply analyze the attached listing image against 5 CRITICAL DIMENSIONS.
    
    [CONTEXT]
    1. TARGET AUDIENCE: ${demographicContext}
       ${audienceDetails}
    2. PRODUCT DIMENSIONS: ${product.productDimensions || 'Standard'} (Check for realistic scale)
    3. SELLING POINT GOAL: ${concept.sellingPointFocus}
    4. PAIN POINT CONTEXT: ${concept.sourceFeature || 'N/A'}
    5. BRAND VISUAL DNA: ${product.analyzedStyle || 'Standard Professional'}
    6. ORIGINAL VISUAL INTENT: ${concept.visualDescription}

    [REAL-TIME BENCHMARKING]:
    Use Google Search to look up "Best Sellers in ${product.category} on Amazon ${product.marketplace}".
    Visually compare the provided image against the current visual trends of the TOP 5 results.

    [AUDIT DIMENSIONS]
    1. **Selling Point Expression**: Does the image clearly communicate the intended benefit? Is it unambiguous?
    2. **Product Consistency**: Does the product look high-quality? Is it the CLEAR FOCAL POINT and well-separated from the background (not blending in)?
    3. **Brand Consistency**: Does the lighting, tone, and style match the "Brand Visual DNA"?
    4. **User Pain Point**: Does the image effectively address/solve the user pain point mentioned?
    5. **Market Competitiveness**: [REAL-TIME CHECK] Compared to the ACTUAL Best Sellers you found in search, is this visually superior? Does it look more "expensive" or "trustworthy"?

    [SCORING RUBRIC]
    10: Perfect execution, top-tier commercial quality. No flaws.
    8-9: Excellent, minor nitpicks (e.g., slight lighting issue).
    6-7: Acceptable but average. Lacks "wow" factor or has one noticeable flaw.
    4-5: Below average. Noticeable flaws in composition or realism.
    1-3: Unusable. Broken, non-compliant, or hallucinations.

    [OUTPUT REQUIREMENT]
    Return a strict JSON object (NO markdown formatting):
    {
      "overallScore": number (1-10),
      "dimensions": {
        "sellingPoint": { "score": number (1-10), "comment": "English critique...", "commentCN": "Chinese translation of critique..." },
        "productConsistency": { "score": number (1-10), "comment": "English critique...", "commentCN": "Chinese translation of critique..." },
        "brandConsistency": { "score": number (1-10), "comment": "English critique...", "commentCN": "Chinese translation of critique..." },
        "userPainPoint": { "score": number (1-10), "comment": "English critique...", "commentCN": "Chinese translation of critique..." },
        "marketCompetitiveness": { "score": number (1-10), "comment": "Compare with SEARCHED REAL-WORLD COMPETITORS. Why is this better/worse?", "commentCN": "与实时搜索到的竞品对比分析..." }
      },
      "suggestion": "Concrete, actionable modification advice to fix the low-scoring areas. (English)",
      "suggestionCN": "Chinese translation of the suggestion.",
      "revisedPrompt": "A fully rewritten, optimized AI image prompt that incorporates the modification advice to generate a perfect version of this concept. MUST BE IN ENGLISH for the image generator. DO NOT TRANSLATE THIS FIELD. [CRITICAL]: Keep the original prompt structure but tweak it to fix the specific issues. Do NOT rewrite entirely."
    }
  `;

  try {
    const parts: Part[] = [];
    const [header, base64Data] = imageUrl.split(',');
    parts.push({ inlineData: { mimeType: header.split(':')[1].split(';')[0], data: base64Data } });
    parts.push({ text: prompt });
    const response = await retryOperation<GenerateContentResponse>(() => ai.models.generateContent({
      model,
      contents: { parts },
      config: { 
        responseMimeType: "application/json",
        temperature: 0.1,
        tools: [{ googleSearch: {} }] 
      }
    }));
    const parsed = parseJSONSafe(response.text);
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
    return { ...parsed, sources };
  } catch (error) {
    console.error("Audit failed:", error);
    throw error;
  }
};

const APLUS_TEMPLATES: APlusTemplateId[] = [
  'single-image-text',
  'background-text',
  'full-image',
  'quad-images-text',
  'dual-images-text'
];

const APLUS_ROLES: APlusSectionRole[] = [
  'USP_HERO',
  'FEATURE_MATRIX',
  'USAGE_SCENARIO',
  'DETAIL_CRAFTSMANSHIP',
  'SOCIAL_PROOF',
  'BRAND_STORY',
  'BONUS'
];

const clampText = (s: any, maxLen: number) => {
  const t = typeof s === 'string' ? s.trim() : '';
  if (!t) return '';
  return t.length > maxLen ? t.slice(0, maxLen) : t;
};

const pickTopFeatures = (features: FeatureItem[], count: number) => {
  // Deduplicate features based on description
  const uniqueFeatures = Array.from(new Map((features || []).map(f => [f.description, f])).values());
  
  const scored = uniqueFeatures
    .filter(f => f?.description && f.description.trim().length > 0)
    .map((f) => {
      let score = 0;
      if ((f.featureType || '').toUpperCase() === 'USP') score += 3;
      if (f.marketingAngle && f.marketingAngle.trim().length > 10) score += 2;
      if (f.emotionalValue && f.emotionalValue.trim().length > 10) score += 2;
      if (f.painPointEvidence && f.painPointEvidence.trim().length > 10) score += 1;
      return { f, score };
    })
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, count).map(x => x.f);
};

const scoreTemplateForRole = (tpl: APlusTemplateId, role: APlusSectionRole, featureCount: number, dna: string) => {
  let score = 0;
  if (role === 'FEATURE_MATRIX' && tpl === 'quad-images-text') score += 80;
  if (role === 'USP_HERO' && (tpl === 'background-text' || tpl === 'full-image')) score += 60;
  if (role === 'DETAIL_CRAFTSMANSHIP' && tpl === 'dual-images-text') score += 70;
  if (role === 'USAGE_SCENARIO' && (tpl === 'full-image' || tpl === 'background-text')) score += 55;
  if (role === 'SOCIAL_PROOF' && tpl === 'single-image-text') score += 45;
  if (role === 'BRAND_STORY' && (tpl === 'background-text' || tpl === 'full-image')) score += 45;

  if (featureCount >= 4 && tpl === 'quad-images-text') score += 20;
  if (featureCount === 2 && tpl === 'dual-images-text') score += 15;
  if (featureCount <= 1 && tpl === 'single-image-text') score += 10;

  const d = (dna || '').toLowerCase();
  if ((d.includes('极简') || d.includes('minimal')) && (tpl === 'background-text' || tpl === 'single-image-text')) score += 10;
  if ((d.includes('科技') || d.includes('tech')) && (tpl === 'full-image' || tpl === 'background-text')) score += 8;
  if ((d.includes('奢') || d.includes('luxury')) && tpl === 'full-image') score += 8;
  return score;
};

const pickTemplate = (role: APlusSectionRole, features: FeatureItem[], product: ProductContext): APlusTemplateId => {
  const dna = product.analyzedStyle || '';
  const featureCount = Math.max(1, (features || []).filter(f => f?.description && f.description.trim().length > 0).length);
  const ranked = APLUS_TEMPLATES
    .map(tpl => ({ tpl, score: scoreTemplateForRole(tpl, role, featureCount, dna) }))
    .sort((a, b) => b.score - a.score);
  return ranked[0]?.tpl || 'background-text';
};

const buildSeedAPlusManifest = (product: ProductContext): APlusManifest => {
  const features = (product.features || []).filter(f => f.description && f.description.trim().length > 0);
  const allSorted = pickTopFeatures(features, features.length);
  
  const usp = allSorted.find(f => (f.featureType || '').toUpperCase() === 'USP') || allSorted[0] || null;
  let available = allSorted.filter(f => f !== usp);

  const consume = (count: number): FeatureItem[] => {
      const taken: FeatureItem[] = [];
      while (taken.length < count) {
          if (available.length === 0) {
             // Recycle from all sorted excluding USP if possible, or just all sorted
             available = allSorted.filter(f => f !== usp);
             if (available.length === 0) available = allSorted; // Last resort
          }
          const f = available.shift();
          if (f) taken.push(f);
          else break; // Should not happen given recycle logic
      }
      return taken;
  };

  const byRoleFeatures: Record<APlusSectionRole, FeatureItem[]> = {
    USP_HERO: usp ? [usp] : consume(1),
    FEATURE_MATRIX: consume(4),
    USAGE_SCENARIO: usp ? [usp] : consume(1),
    DETAIL_CRAFTSMANSHIP: consume(2),
    SOCIAL_PROOF: consume(1),
    BRAND_STORY: usp ? [usp] : consume(1),
    BONUS: consume(1),
  };

  const slots: APlusSlotPlan[] = Array.from({ length: 7 }).map((_, slotIndex) => {
    const role = APLUS_ROLES[slotIndex] || 'BONUS';
    const roleFeatures = byRoleFeatures[role] || [];
    const templateId = pickTemplate(role, roleFeatures, product);
    const isQuad = templateId === 'quad-images-text';
    const isDual = templateId === 'dual-images-text';
    const aspectRatio: '4:3' | '16:9' = isQuad ? '4:3' : (templateId === 'single-image-text' ? '4:3' : '16:9');
    const count = isQuad ? 4 : (isDual ? 2 : 1);

    const detailedAudienceProfile = `Roles: ${(product.audienceIdentity || []).join(', ') || 'General'}; Age: ${product.audienceAge || 'Standard'}; Gender: ${(product.audienceGender || []).join(', ') || 'Mixed'}; Aesthetic: ${product.audienceAesthetic || 'Standard'}.`;
    const dna = product.analyzedStyle ? `Brand Visual DNA: ${product.analyzedStyle}.` : `Brand Visual DNA: Standard high-end editorial.`;

    const images = Array.from({ length: count }).map((__, i) => {
      const f = roleFeatures[i] || roleFeatures[0] || null;
      const mk = f?.marketingAngle ? ` ${f.marketingAngle}` : '';
      const emo = f?.emotionalValue ? ` ${f.emotionalValue}` : '';
      const featDesc = f?.description ? `Feature: ${f.description}.` : `Feature: Core value proposition.`;
      const base = `${dna} Marketplace: ${product.marketplace}. Target audience: ${detailedAudienceProfile} Product: ${product.productName}.`;

      const visualDescription =
        isQuad || isDual
          ? `${base} ${featDesc}${mk}${emo} Close-up macro editorial product photography with environmental context. One clear feature focus. No collage. No text. Keep clean margins and negative space. NO PLAIN WHITE BACKGROUND.`
          : role === 'USAGE_SCENARIO' || role === 'USP_HERO' || role === 'BRAND_STORY'
            ? `${base} ${featDesc}${mk}${emo} High-end lifestyle scene demonstrating the benefit in action. Keep product as the hero, leave ample negative space for text overlay, no text in image. NO PLAIN WHITE BACKGROUND.`
            : `${base} ${featDesc}${mk}${emo} Clean infographic-style background photography with ample negative space and contextual texture, no text in image, no logos. NO PLAIN WHITE BACKGROUND.`;

      return {
        type: (role === 'USAGE_SCENARIO' || role === 'USP_HERO' || role === 'BRAND_STORY') ? ImageType.LIFESTYLE : (isQuad || isDual ? ImageType.CLOSEUP : ImageType.INFOGRAPHIC),
        title: isQuad || isDual ? `Tile ${i + 1}` : `${role} ${slotIndex + 1}`,
        visualDescription,
        sourceFeature: f?.description || undefined
      };
    });

    const copy = {
      headline: clampText(roleFeatures[0]?.marketingAngle || roleFeatures[0]?.description || '', 48),
      subheadline: clampText(roleFeatures[0]?.emotionalValue || roleFeatures[0]?.painPointEvidence || '', 90),
      bullets: (isQuad ? images.map(x => clampText(x.sourceFeature || '', 42)).filter(Boolean) : undefined) as any
    };

    return { slotIndex, role, templateId, aspectRatio, images, copy };
  });

  return {
    version: 1,
    createdAt: Date.now(),
    productName: product.productName,
    marketplace: product.marketplace || 'US',
    slots
  };
};

const validateAPlusManifest = (raw: any, seed: APlusManifest): APlusManifest => {
  const safeSlots: APlusSlotPlan[] = [];
  const rawSlots = Array.isArray(raw?.slots) ? raw.slots : [];
  for (let i = 0; i < 7; i++) {
    const seedSlot = seed.slots[i];
    const s = rawSlots.find((x: any) => x?.slotIndex === i) || rawSlots[i] || null;
    const templateId: APlusTemplateId = APLUS_TEMPLATES.includes(s?.templateId) ? s.templateId : seedSlot.templateId;
    const role: APlusSectionRole = APLUS_ROLES.includes(s?.role) ? s.role : seedSlot.role;
    const isQuad = templateId === 'quad-images-text';
    const isDual = templateId === 'dual-images-text';
    const aspectRatio: '4:3' | '16:9' = s?.aspectRatio === '4:3' || s?.aspectRatio === '16:9'
      ? s.aspectRatio
      : seedSlot.aspectRatio;
    const count = isQuad ? 4 : (isDual ? 2 : 1);
    const imagesIn = Array.isArray(s?.images) ? s.images : [];
    const images = Array.from({ length: count }).map((_, idx) => {
      const ri = imagesIn[idx] || null;
      const seedImg = seedSlot.images[idx] || seedSlot.images[0];
      return {
        type: Object.values(ImageType).includes(ri?.type) ? ri.type : seedImg.type,
        title: typeof ri?.title === 'string' && ri.title.trim() ? ri.title.trim() : seedImg.title,
        visualDescription: typeof ri?.visualDescription === 'string' && ri.visualDescription.trim().length > 10 ? ri.visualDescription.trim() : seedImg.visualDescription,
        visualDescriptionCN: typeof ri?.visualDescriptionCN === 'string' ? ri.visualDescriptionCN.trim() : '',
        sourceFeature: typeof ri?.sourceFeature === 'string' ? ri.sourceFeature : seedImg.sourceFeature
      };
    });
    const copy = s?.copy && typeof s.copy === 'object'
      ? {
          headline: clampText(s.copy.headline, 60) || seedSlot.copy?.headline,
          headlineCN: typeof s.copy.headlineCN === 'string' ? s.copy.headlineCN : '',
          subheadline: clampText(s.copy.subheadline, 120) || seedSlot.copy?.subheadline,
          subheadlineCN: typeof s.copy.subheadlineCN === 'string' ? s.copy.subheadlineCN : '',
          bullets: Array.isArray(s.copy.bullets) ? s.copy.bullets.map((b: any) => clampText(b, 60)).filter(Boolean).slice(0, 6) : seedSlot.copy?.bullets,
          bulletsCN: Array.isArray(s.copy.bulletsCN) ? s.copy.bulletsCN.filter((b:any)=>typeof b==='string').slice(0, 6) : []
        }
      : seedSlot.copy;
    safeSlots.push({ slotIndex: i, role, templateId, aspectRatio, images, copy });
  }

  return {
    version: 1,
    createdAt: typeof raw?.createdAt === 'number' ? raw.createdAt : seed.createdAt,
    productName: typeof raw?.productName === 'string' ? raw.productName : seed.productName,
    marketplace: typeof raw?.marketplace === 'string' ? raw.marketplace : seed.marketplace,
    slots: safeSlots
  };
};

export const generateAPlusManifest = async (product: ProductContext, options?: { signal?: AbortSignal }): Promise<APlusManifest> => {
  const seed = buildSeedAPlusManifest(product);
  const ai = getClient();
  const modelName = product.strategyModelPreference || "gemini-3-flash-preview";

  const audienceProfile = `
Roles: ${(product.audienceIdentity || []).join(', ') || 'General'}
Age: ${product.audienceAge || 'Standard'}
Gender: ${(product.audienceGender || []).join(', ') || 'Mixed'}
Aesthetic: ${product.audienceAesthetic || 'Standard'}
Values: ${(product.audienceValue || []).join(', ') || 'General value'}
Housing: ${product.housingType || 'Standard'}
`;

  const featureList = pickTopFeatures(product.features || [], 25)
    .map((f, idx) => ({
      index: idx,
      description: f.description,
      marketingAngle: f.marketingAngle,
      emotionalValue: f.emotionalValue,
      painPointEvidence: f.painPointEvidence,
      featureType: f.featureType
    }));

  const prompt = `
Role: Senior Amazon A+ Creative Director & Visual Systems Designer.
Goal: Create a 7-slot "Premium A+ Image Engine" plan with automatic template selection.

[INPUT]
- Product Name: ${product.productName}
- Category: ${product.parentCategory} > ${product.category}
- Marketplace: ${product.marketplace}
- Product Dimensions: ${product.productDimensions || 'Not specified'}
- Audience Profile:
${audienceProfile}
- Brand Visual DNA (text):
${product.analyzedStyle || 'No specific DNA. Use high-end editorial minimal style.'}

- Selling Point Translator (features):
${JSON.stringify(featureList)}

[AVAILABLE TEMPLATES]
${JSON.stringify(APLUS_TEMPLATES)}

[REQUIREMENTS]
1. Output JSON ONLY and MUST match the provided schema.
2. Use exactly 7 slots (slotIndex 0..6).
3. For each slot:
   - role must be one of: ${JSON.stringify(APLUS_ROLES)}
   - templateId must be one of: ${JSON.stringify(APLUS_TEMPLATES)}
   - aspectRatio must be "4:3" or "16:9"
   - images length must match template:
     - quad-images-text => 4 images, each title "Tile 1..4"
     - dual-images-text => 2 images, each title "Tile 1..2"
     - others => 1 image
4. visualDescription MUST be in English and MUST NOT ask the image model to render text/logos.
5. Avoid specific color words for the product itself (use "same as reference" wording).
6. Make the overall flow conversion-oriented: hero -> feature proof -> scenario -> detail -> trust.
7. Provide Simplified Chinese translations for:
   - visualDescription -> visualDescriptionCN
   - copy.headline -> copy.headlineCN
   - copy.subheadline -> copy.subheadlineCN
   - copy.bullets -> copy.bulletsCN
8. **CRITICAL**: Assign a UNIQUE selling point/feature to each image tile across the entire plan.
   - Do NOT repeat the same feature in multiple slots (unless it's the main USP in Hero and Summary).
   - For Quad/Dual templates, ensure each tile highlights a DIFFERENT aspect.
   - If you run out of features, invent complementary visual angles (e.g., texture, durability, safety, ease of use) derived from the main features.

[SEED PLAN]
${JSON.stringify(seed)}

[OUTPUT SCHEMA]
{
  "version": 1,
  "createdAt": ${Date.now()},
  "productName": "${product.productName}",
  "marketplace": "${product.marketplace}",
  "slots": [
    {
      "slotIndex": 0,
      "role": "USP_HERO",
      "templateId": "background-text",
      "aspectRatio": "16:9",
      "images": [
        { "type": "LIFESTYLE", "title": "Tile 1", "visualDescription": "...", "visualDescriptionCN": "...", "sourceFeature": "..." }
      ],
      "copy": { "headline": "...", "headlineCN": "...", "subheadline": "...", "subheadlineCN": "...", "bullets": ["..."], "bulletsCN": ["..."] }
    }
  ]
}
`;

  try {
    const response = await retryOperation<GenerateContentResponse>(() => ai.models.generateContent({
      model: modelName,
      contents: { parts: [{ text: prompt }] },
      config: { responseMimeType: "application/json", temperature: 0.3 }
    }), 3, 1000, options?.signal);
    const raw = parseJSONSafe(response.text);
    return validateAPlusManifest(raw, seed);
  } catch (e) {
    if ((e as any).name === 'AbortError') throw e;
    return seed;
  }
};

export const editConceptImage = async (
  originalImageUrl: string,
  instruction: string,
  maskImageUrl?: string,
  options?: { signal?: AbortSignal }
): Promise<{ url: string }> => {
  const ai = getClient();
  const modelName = "gemini-3-pro-image-preview";

  const parts: Part[] = [];

  if (originalImageUrl) {
    const [header, base64] = originalImageUrl.split(',');
    parts.push({ inlineData: { mimeType: header.split(':')[1].split(';')[0], data: base64 } });
  }

  if (maskImageUrl) {
     const [header, base64] = maskImageUrl.split(',');
     parts.push({ inlineData: { mimeType: header.split(':')[1].split(';')[0], data: base64 } });
     parts.push({ text: "IMAGE 1 is the Source Image. IMAGE 2 is the Mask Image (White = Edit Area, Black = Keep Area). TASK: Edit the Source Image based on the instruction, applying changes ONLY to the area defined by the White pixels in the Mask Image. The Black pixels area must remain identical to the Source Image. Do NOT simply overlay the mask. INSTRUCTION:" });
  } else {
     parts.push({ text: "INSTRUCTION:" });
  }

  parts.push({ text: `${instruction}. Maintain the original style, lighting, and texture. Ensure high resolution and photorealistic quality. The edited area must blend seamlessly with the surrounding pixels, matching the grain and noise of the original image. Do not introduce blur or compression artifacts.` });

  try {
    const response = await retryOperation<GenerateContentResponse>(
      () => ai.models.generateContent({
        model: modelName,
        contents: { parts }
      }),
      3,
      1000,
      options?.signal
    );

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return { url: `data:${part.inlineData.mimeType || "image/png"};base64,${part.inlineData.data}` };
      }
    }
    throw new Error("No image generated from edit");
  } catch (error: any) {
    console.error("Edit failed:", error);
    throw error;
  }
};

export const upscaleConceptImage = async (
  imageUrl: string,
  concept: ListingImageConcept,
  product: ProductContext,
  options?: { signal?: AbortSignal }
): Promise<{ url: string }> => {
  const ai = getClient();
  // Always use the pro model for upscaling
  const model = "gemini-3-pro-image-preview";
  
  const parts: Part[] = [];
  const [header, base64Data] = imageUrl.split(',');
  parts.push({ inlineData: { mimeType: header.split(':')[1].split(';')[0], data: base64Data } });
  
  const prompt = `
    Role: Professional Retoucher & High-End Image Upscaler.
    Task: Upscale this image to 4K resolution and transform it into a Hyper-Realistic Photograph.

    [CRITICAL OBJECTIVE]:
    Eliminate all "AI-generated" artifacts (plastic skin, oversmoothed textures, unnatural glow, perfect symmetry). 
    The result must be indistinguishable from a high-end commercial photograph taken with a DSLR camera (e.g., Sony A7R V or Hasselblad).

    [DETAILED INSTRUCTIONS]:
    1. RESOLUTION & CLARITY: Output in native 4K. Sharpen details naturally without over-sharpening artifacts.
    2. TEXTURE & MICRO-DETAILS: 
       - Skin: Visible pores, fine hairs, natural imperfections, subsurface scattering.
       - Materials: Realistic fabric weave, wood grain, metal brushed texture, dust particles on surfaces, scratches/wear where appropriate.
       - Environment: Natural surface irregularities, not perfectly flat or smooth.
    3. LIGHTING & ATMOSPHERE:
       - Physically accurate global illumination and ambient occlusion.
       - Natural lighting falloff (inverse square law).
       - Volumetric lighting where appropriate.
       - Realistic reflections and refractions (fresnel effect).
    4. PHOTOGRAPHIC CHARACTERISTICS:
       - Simulate a high-quality lens (e.g., 85mm f/1.8).
       - Subtle Depth of Field (Bokeh) for depth, but keep the product sharp.
       - Slight Film Grain (ISO 100-200) to add organic texture.
       - Chromatic aberration (very subtle) at edges for realism.
    5. FIDELITY: Strictly preserve the original composition, pose, and product identity. Do not hallucinate new objects.
    6. HUMAN FEATURES: Ensure eyes are open and looking natural (unless the original image explicitly shows sleeping/closed eyes intent). Fix any "dead" or "zombie" stares common in AI.

    [STRICT NEGATIVE]:
    AI-look, plastic texture, wax skin, airbrushed, cartoonish, 3D render look, oversaturated, flat lighting, blurry details, pixelated, artifacts, distorted features, closed eyes (unless specified).

    Original Visual Intent: ${concept.visualDescription}
  `;
  
  parts.push({ text: prompt });
  
  const allowedAR = new Set(['1:1','16:9','9:16','4:3','3:4']);
  const ar = allowedAR.has(product.aspectRatio as any) ? product.aspectRatio : '16:9';

  try {
    const response = await retryOperation<GenerateContentResponse>(() => ai.models.generateContent({
      model,
      contents: { parts },
      config: { 
        imageConfig: { 
           imageSize: '4K',
           aspectRatio: ar
        }
      }
    }), 2, 2000, options?.signal);

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return { url: `data:${part.inlineData.mimeType || "image/png"};base64,${part.inlineData.data}` };
      }
    }
    throw new Error("No upscaled image generated");
  } catch (error) {
    console.error("Upscale failed:", error);
    throw error;
  }
};

export default {
  translateText,
  refinePromptWithInstruction,
  extractVisualFeatures,
  batchCreateVariantConcepts,
  forkConceptWithVariant,
  mineSingleFeature,
  analyzeImageStyle,
  analyzeBrandStyle,
  generateMoodboardImage,
  recommendSmartFont,
  regenerateSingleConceptStrategy,
  generateListingStrategy,
  generateAPlusManifest,
  generateConceptImage,
  auditGeneratedImage,
  editConceptImage,
  upscaleConceptImage
};
