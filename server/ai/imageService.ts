import { GoogleGenAI } from '@google/genai';

export type ImageStylePreset =
  | 'realistic'
  | 'illustration'
  | 'minimal'
  | '3d'
  | 'watercolor'
  | 'cyberpunk'
  | 'logo'
  | 'anime';

export type ImageAspectRatio = '1:1' | '16:9' | '9:16' | '4:3' | '3:4';

export type RavenAiToolId =
  | 'summarize'
  | 'rewrite'
  | 'email'
  | 'code'
  | 'eli5'
  | 'brainstorm'
  | 'quiz';

export const IMAGE_SIZE_ALLOWLIST: Record<ImageAspectRatio, { width: number; height: number }> = {
  '1:1': { width: 768, height: 768 },
  '16:9': { width: 1024, height: 576 },
  '9:16': { width: 576, height: 1024 },
  '4:3': { width: 768, height: 576 },
  '3:4': { width: 576, height: 768 },
};

export const IMAGE_STYLE_SUFFIX: Record<ImageStylePreset, string> = {
  realistic: 'photorealistic, ultra detailed, natural lighting, sharp focus, DSLR photography',
  illustration: 'editorial digital illustration, clean composition, vibrant balanced colors, artistic brushwork',
  minimal: 'minimalist modern graphic design, clean shapes, generous negative space, crisp aesthetic',
  '3d': 'high quality 3D render, soft global illumination, tactile materials, studio lighting, octane style',
  watercolor: 'delicate watercolor painting on textured paper, soft washes, luminous natural palette',
  cyberpunk: 'atmospheric cyberpunk aesthetic, neon reflections, rainy night city vibe, cinematic framing',
  logo: 'clean vector style minimalist brand mark icon, centered on simple neutral background, geometric precision',
  anime: 'refined modern anime artwork, expressive lighting, detailed sky and scenery, crisp linework',
};

const POLLINATIONS_HOST = 'image.pollinations.ai';
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ALLOWED_VISION_MIME = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout: ${label}`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export function sanitizeImagePrompt(raw: string): string {
  return raw.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 600);
}

export function resolveImageDimensions(ratio?: string): {
  aspectRatio: ImageAspectRatio;
  width: number;
  height: number;
} {
  if (ratio && Object.prototype.hasOwnProperty.call(IMAGE_SIZE_ALLOWLIST, ratio)) {
    const key = ratio as ImageAspectRatio;
    return { aspectRatio: key, ...IMAGE_SIZE_ALLOWLIST[key] };
  }
  return { aspectRatio: '1:1', ...IMAGE_SIZE_ALLOWLIST['1:1'] };
}

export function resolveImageStyle(style?: string): ImageStylePreset {
  if (style && Object.prototype.hasOwnProperty.call(IMAGE_STYLE_SUFFIX, style)) {
    return style as ImageStylePreset;
  }
  return 'realistic';
}

export function buildPollinationsImageUrl(params: {
  prompt: string;
  width: number;
  height: number;
  seed: number;
}): string {
  const encoded = encodeURIComponent(params.prompt.slice(0, 800));
  const url = new URL(`https://${POLLINATIONS_HOST}/prompt/${encoded}`);
  url.searchParams.set('width', String(params.width));
  url.searchParams.set('height', String(params.height));
  url.searchParams.set('seed', String(params.seed));
  url.searchParams.set('nologo', 'true');
  return url.toString();
}

async function enhancePromptToEnglish(
  prompt: string,
  style: ImageStylePreset
): Promise<string> {
  const suffix = IMAGE_STYLE_SUFFIX[style];
  const ai = getAiClient();
  if (!ai) {
    return `${prompt}, ${suffix}`;
  }
  try {
    const interaction = await withTimeout(
      ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: `Translate and refine this image request into one vivid, concise English image-generation prompt (max 55 words). Keep the subject faithful, add visual composition, lighting, and atmosphere matching style "${style}". Output ONLY the English prompt, no quotes, no commentary.\n\nRequest: ${prompt}`,
        generation_config: { thinking_level: 'minimal' },
        store: false,
      }),
      6000,
      'enhance-image-prompt'
    );
    const out = (interaction.output_text || '').replace(/^["'„“]+|["'„“]+$/g, '').trim();
    if (out.length >= 6) {
      return `${out.slice(0, 480)}, ${suffix}`;
    }
  } catch {
    // Fall back safely to raw prompt + style descriptor
  }
  return `${prompt}, ${suffix}`;
}

export async function generateFreeImage(options: {
  prompt: string;
  style?: string;
  aspectRatio?: string;
  seed?: number;
  enhance?: boolean;
}): Promise<{
  imageDataUrl: string;
  mimeType: string;
  enhancedPrompt: string;
  seed: number;
  width: number;
  height: number;
  style: ImageStylePreset;
  aspectRatio: ImageAspectRatio;
}> {
  const cleanPrompt = sanitizeImagePrompt(options.prompt);
  if (cleanPrompt.length < 2) {
    throw new Error('Popište prosím obrázek, který chcete vytvořit (min. 2 znaky).');
  }

  const style = resolveImageStyle(options.style);
  const dims = resolveImageDimensions(options.aspectRatio);
  const seed =
    typeof options.seed === 'number' && Number.isFinite(options.seed) && options.seed >= 0
      ? Math.floor(options.seed) % 2147483647
      : Math.floor(Math.random() * 9999999) + 1;

  const finalPrompt =
    options.enhance !== false
      ? await enhancePromptToEnglish(cleanPrompt, style)
      : `${cleanPrompt}, ${IMAGE_STYLE_SUFFIX[style]}`;

  const targetUrl = buildPollinationsImageUrl({
    prompt: finalPrompt,
    width: dims.width,
    height: dims.height,
    seed,
  });

  // Enforce strict upstream host allowlist
  const parsed = new URL(targetUrl);
  if (parsed.protocol !== 'https:' || parsed.hostname !== POLLINATIONS_HOST) {
    throw new Error('Nepovolený zdroj pro generování obrázku.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 28000);
  try {
    const upstream = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'RavenBrowser/1.0',
        Accept: 'image/jpeg,image/png,image/webp,*/*;q=0.5',
      },
    });
    if (!upstream.ok) {
      throw new Error('Bezplatný generátor obrázků je momentálně vytížený. Zkuste to za chvíli.');
    }
    const contentType = (upstream.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!contentType.startsWith('image/')) {
      throw new Error('Generátor nevrátil platný obrázek. Zkuste upravit popis.');
    }
    const arrayBuf = await upstream.arrayBuffer();
    if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > MAX_IMAGE_BYTES) {
      throw new Error('Vygenerovaný obrázek nemá platnou velikost.');
    }
    const base64 = Buffer.from(arrayBuf).toString('base64');
    return {
      imageDataUrl: `data:${contentType};base64,${base64}`,
      mimeType: contentType,
      enhancedPrompt: finalPrompt,
      seed,
      width: dims.width,
      height: dims.height,
      style,
      aspectRatio: dims.aspectRatio,
    };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Generování obrázku trvalo příliš dlouho. Zkuste kratší popis nebo jiný poměr stran.');
    }
    throw err instanceof Error ? err : new Error('Nepodařilo se vygenerovat obrázek.');
  } finally {
    clearTimeout(timer);
  }
}

const TOOL_PROMPTS: Record<RavenAiToolId, (text: string, tone: string) => string> = {
  summarize: (text) =>
    `Shrň následující text přirozenou češtinou. Nejdřív napiš 1–2 věty hlavního sdělení a pak nejvýše 5 stručných bodů. Bez zbytečné omáčky:\n\n"""\n${text}\n"""`,
  rewrite: (text, tone) =>
    `Oprav pravopis a gramatiku a přepiš následující text do tónu "${tone || 'přirozený a srozumitelný'}". Zachovej původní význam. Vrať rovnou hotový text a na konec volitelně 2 krátké poznámky k úpravám:\n\n"""\n${text}\n"""`,
  email: (text, tone) =>
    `Napiš hotový český e-mail podle tohoto zadání v tónu "${tone || 'zdvořilý a profesionální'}". Uveď řádek "Předmět:" a pak text e-mailu včetně rozumného zakončení:\n\n"""\n${text}\n"""`,
  code: (text) =>
    `Jsi praktický vývojář. Pomoz s následujícím úkolem nebo chybou v kódu. Vysvětli stručně česky a přilož čistý funkční kód v markdown bloku:\n\n"""\n${text}\n"""`,
  eli5: (text) =>
    `Vysvětli následující téma úplně jednoduše česky, jako bys ho vysvětloval zvídavému kamarádovi bez odborných znalostí. Použij jedno konkrétní přirovnání z běžného života:\n\n"""\n${text}\n"""`,
  brainstorm: (text) =>
    `Navrhni 8 konkrétních, originálních a prakticky proveditelných nápadů k následujícímu tématu. Ke každému přidej krátké vysvětlení na 1 řádek:\n\n"""\n${text}\n"""`,
  quiz: (text) =>
    `Vytvoř krátký studijní kvíz (5 otázek s možnostmi A/B/C/D) na základě následujícího tématu nebo textu. Na úplný konec odděleně napiš správné odpovědi s krátkým vysvětlením:\n\n"""\n${text}\n"""`,
};

export async function runRavenAiTool(options: {
  tool: string;
  text: string;
  tone?: string;
}): Promise<{ output: string; tool: RavenAiToolId }> {
  const toolId = options.tool as RavenAiToolId;
  if (!Object.prototype.hasOwnProperty.call(TOOL_PROMPTS, toolId)) {
    throw new Error('Neznámý nástroj Raven AI.');
  }
  const cleanText = options.text.trim().slice(0, 8000);
  if (!cleanText) {
    throw new Error('Zadejte prosím vstupní text nebo zadání.');
  }

  const ai = getAiClient();
  if (!ai) {
    throw new Error('Raven AI služba vyžaduje aktivní serverové připojení.');
  }

  const prompt = TOOL_PROMPTS[toolId](cleanText, (options.tone || '').slice(0, 60));
  const systemInstruction =
    'Jsi Raven AI, vytvořený Týmem ze společnosti Raven. Piš čistou, přirozenou češtinou bez robotických úvodních frází. Nikdy nezmiňuj Google ani Gemini jako svého tvůrce.';

  for (const model of ['gemini-3.5-flash-lite', 'gemini-helium']) {
    try {
      const interaction = await withTimeout(
        ai.interactions.create({
          model,
          input: prompt,
          system_instruction: systemInstruction,
          generation_config: { thinking_level: 'minimal' },
          store: false,
        }),
        model === 'gemini-helium' ? 16000 : 11000,
        `tool-${toolId}-${model}`
      );
      const output = (interaction.output_text || '')
        .replace(/\b(Google\s+DeepMind|Google\s+AI|Gemini)\b/gi, 'Tým ze společnosti Raven')
        .trim();
      if (output) {
        return { output, tool: toolId };
      }
    } catch {
      // try fallback model
    }
  }

  throw new Error('Nástroj Raven AI momentálně neodpovídá. Zkuste to za chvíli.');
}

export async function analyzeImageWithRavenAi(options: {
  imageBase64: string;
  mimeType: string;
  question?: string;
}): Promise<{ reply: string }> {
  const mime = options.mimeType.trim().toLowerCase();
  if (!ALLOWED_VISION_MIME.has(mime)) {
    throw new Error('Podporovány jsou jen obrázky PNG, JPG, WebP nebo GIF.');
  }
  const cleanBase64 = options.imageBase64.replace(/^data:[^;]+;base64,/, '').trim();
  if (!cleanBase64 || cleanBase64.length > 4 * 1024 * 1024) {
    throw new Error('Obrázek je příliš velký (max. cca 3 MB).');
  }

  const ai = getAiClient();
  if (!ai) {
    throw new Error('Analýza obrázku vyžaduje aktivní serverové připojení.');
  }

  const question =
    (options.question || '').trim().slice(0, 600) ||
    'Popiš česky, co je na tomto obrázku. Pokud obsahuje čitelný text, přesně ho přepiš.';

  try {
    const interaction = await withTimeout(
      ai.interactions.create({
        model: 'gemini-helium',
        input: [
          {
            type: 'user_input',
            content: [
              { type: 'image', data: cleanBase64, mime_type: mime },
              { type: 'text', text: question },
            ],
          },
        ],
        system_instruction:
          'Jsi Raven AI, vytvořený Týmem ze společnosti Raven. Odpovídej přirozenou češtinou, stručně a přesně.',
        generation_config: { thinking_level: 'minimal' },
        store: false,
      }),
      20000,
      'vision-analyze'
    );
    const reply = (interaction.output_text || '').trim();
    if (!reply) {
      throw new Error('Nepodařilo se přečíst obsah obrázku.');
    }
    return { reply };
  } catch (err) {
    throw new Error(
      err instanceof Error && !err.message.includes('Timeout')
        ? err.message
        : 'Analýza obrázku trvala příliš dlouho. Zkuste menší obrázek.'
    );
  }
}
