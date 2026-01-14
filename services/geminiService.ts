
// Client-side shim that calls the server API route so the GEMINI key is never exposed to the browser.
const sanitizeArgs = (args: any[]) => {
  try {
    return args.map((a) => {
      if (!a || typeof a !== 'object') return a;
      // If the argument itself is an AbortSignal, drop it
      if ('aborted' in a && typeof a.aborted === 'boolean' && typeof a.addEventListener !== 'function') {
        return undefined;
      }
      // If the argument is an options object that may contain a `signal`, remove that key
      if ('signal' in a && a && typeof a === 'object') {
        const copy = { ...a } as any;
        try { delete copy.signal; } catch (e) {}
        return copy;
      }
      return a;
    });
  } catch (e) {
    return args;
  }
};

const callApi = async (action: string, args: any[]) => {
  // Find signal in args
  let signal: AbortSignal | undefined;
  for (const arg of args) {
    if (arg && typeof arg === 'object' && 'signal' in arg && arg.signal instanceof AbortSignal) {
      signal = arg.signal;
      break;
    }
  }

  const safeArgs = sanitizeArgs(args || []);
  const res = await fetch('/api/gemini', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, args: safeArgs }),
    signal
  });
  const contentType = res.headers.get('content-type') || '';
  const rawText = await res.text();

  let payload: any = null;
  if (contentType.includes('application/json')) {
    try {
      payload = rawText ? JSON.parse(rawText) : null;
    } catch (e) {
      payload = null;
    }
  } else {
    try {
      payload = rawText ? JSON.parse(rawText) : null;
    } catch (e) {
      payload = null;
    }
  }

  if (!res.ok) {
    const message =
      payload?.error ||
      (typeof payload?.message === 'string' ? payload.message : null) ||
      (rawText ? `API returned non-JSON (${res.status}). ${rawText.slice(0, 200)}` : `API Error (${res.status})`);
    throw new Error(message);
  }

  if (payload && typeof payload === 'object' && 'result' in payload) return payload.result;
  if (!rawText) return null;
  throw new Error(`API returned unexpected response (${res.status}). ${rawText.slice(0, 200)}`);
};

export const translateText = (...args: any[]) => callApi('translateText', args);
export const refinePromptWithInstruction = (...args: any[]) => callApi('refinePromptWithInstruction', args);
export const extractVisualFeatures = (...args: any[]) => callApi('extractVisualFeatures', args);
export const batchCreateVariantConcepts = (...args: any[]) => callApi('batchCreateVariantConcepts', args);
export const forkConceptWithVariant = (...args: any[]) => callApi('forkConceptWithVariant', args);
export const mineSingleFeature = (...args: any[]) => callApi('mineSingleFeature', args);
export const analyzeImageStyle = (...args: any[]) => callApi('analyzeImageStyle', args);
export const analyzeBrandStyle = (...args: any[]) => callApi('analyzeBrandStyle', args);
export const generateMoodboardImage = (...args: any[]) => callApi('generateMoodboardImage', args);
export const recommendSmartFont = (...args: any[]) => callApi('recommendSmartFont', args);
export const regenerateSingleConceptStrategy = (...args: any[]) => callApi('regenerateSingleConceptStrategy', args);
export const generateListingStrategy = (...args: any[]) => callApi('generateListingStrategy', args);
export const generateAPlusManifest = (...args: any[]) => callApi('generateAPlusManifest', args);
export const generateConceptImage = (...args: any[]) => callApi('generateConceptImage', args);
export const auditGeneratedImage = (...args: any[]) => callApi('auditGeneratedImage', args);
export const editConceptImage = (...args: any[]) => callApi('editConceptImage', args);
export const upscaleConceptImage = (...args: any[]) => callApi('upscaleConceptImage', args);
export const regenerateCopyOption = (...args: any[]) => callApi('regenerateCopyOption', args);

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
  upscaleConceptImage,
  regenerateCopyOption
};

