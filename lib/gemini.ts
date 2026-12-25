import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { KARACHI_STOPS } from '@/data/karachi-routes';
import type {
  AnalyzePhotoResponse,
  ChatRouteResponse,
  HazardCategory,
  HazardSeverity,
} from '@/types/transit';

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const STOP_IDS = KARACHI_STOPS.map((s) => s.id);
const STOP_ID_SET = new Set(STOP_IDS);
const VALID_ROUTE_IDS = new Set(['opt-brt', 'opt-peoples', 'opt-rickshaw', 'opt-ridehail']);

function getClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim().length < 10) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const ChatOutputSchema = z.object({
  reply: z.string().min(1).max(1000),
  language: z.enum(['en', 'roman_ur', 'ur']),
  originStopId: z.string().nullable().optional(),
  destinationStopId: z.string().nullable().optional(),
  recommendedRouteId: z.string().nullable().optional(),
  recommendedMode: z
    .enum(['BRT', 'PeoplesBus', 'LocalBus', 'Rickshaw', 'RideHail'])
    .nullable()
    .optional(),
});

const PhotoOutputSchema = z.object({
  category: z.enum(['Traffic', 'Crowd', 'Waterlogging', 'Roadblock']),
  severity: z.enum(['Low', 'Medium', 'High']),
  aiSummary: z.string().min(1).max(160),
  confidence: z.enum(['High', 'Medium', 'Low']),
});

const chatJsonSchema = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description: 'Helpful concise transit reply in the same language (en, roman_ur, or Urdu script).',
    },
    language: {
      type: 'string',
      enum: ['en', 'roman_ur', 'ur'],
    },
    originStopId: {
      type: ['string', 'null'],
      description: `Exact stop ID from: ${STOP_IDS.join(', ')}`,
    },
    destinationStopId: {
      type: ['string', 'null'],
      description: `Exact stop ID from: ${STOP_IDS.join(', ')}`,
    },
    recommendedRouteId: {
      type: ['string', 'null'],
      description: 'One of: opt-brt, opt-peoples, opt-rickshaw, opt-ridehail',
    },
    recommendedMode: {
      type: ['string', 'null'],
      enum: ['BRT', 'PeoplesBus', 'LocalBus', 'Rickshaw', 'RideHail', null],
    },
  },
  required: [
    'reply',
    'language',
    'originStopId',
    'destinationStopId',
    'recommendedRouteId',
    'recommendedMode',
  ],
};

const photoJsonSchema = {
  type: 'object',
  properties: {
    category: {
      type: 'string',
      enum: ['Traffic', 'Crowd', 'Waterlogging', 'Roadblock'],
    },
    severity: {
      type: 'string',
      enum: ['Low', 'Medium', 'High'],
    },
    aiSummary: {
      type: 'string',
      description: 'One concise commuter-facing summary line (max 110 characters).',
    },
    confidence: {
      type: 'string',
      enum: ['High', 'Medium', 'Low'],
    },
  },
  required: ['category', 'severity', 'aiSummary', 'confidence'],
};

function safeParseJson(rawText: string): unknown {
  const trimmed = rawText.trim();
  if (!trimmed) return {};
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenced) {
      return JSON.parse(fenced[1]);
    }
    const obj = trimmed.match(/\{[\s\S]*\}/);
    if (obj) {
      return JSON.parse(obj[0]);
    }
    throw new Error('Invalid JSON returned by model');
  }
}

async function withAbortTimeout<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  ms = 12_000
): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      fn(controller.signal),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(new Error('Gemini request timed out'));
        }, ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function runChatRoute(
  message: string,
  context: string
): Promise<ChatRouteResponse> {
  const ai = getClient();
  if (!ai) return fallbackChatRoute(message);

  try {
    const interaction = await withAbortTimeout((signal) =>
      ai.interactions.create(
        {
          model: MODEL,
          system_instruction:
            'You are Safar Saathi, a Karachi public transit assistant. Always match the user language and script: ' +
            'if the user writes in Urdu script or asks for Urdu (اردو / Urdu mein), reply strictly in Urdu script (اردو رسم الخط), never Roman Urdu. ' +
            'If they write in Roman Urdu, reply in Roman Urdu. If they write in English, reply in English. ' +
            'Recommend the best transit option using verified fares: Green Line BRT PKR 15–55 (dedicated track, 0% jam penalty), ' +
            'Peoples Bus Red/EV PKR 80 (<=15 km) or PKR 120 (>15 km) and Pink Bus PKR 50 flat (women-only), ' +
            'Auto Rickshaw base PKR 100 + PKR 22–32/km, Ride-Hail Bike ~PKR 20–26/km & Car ~PKR 48–62/km. ' +
            'Use only valid stop IDs from the provided list.',
          input: `${context}\n\nCommuter question: ${message}`,
          generation_config: {
            thinking_level: 'minimal',
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: chatJsonSchema,
          },
          store: false,
        },
        { signal }
      )
    );

    const rawText = interaction.output_text?.trim() || '{}';
    const parsed = ChatOutputSchema.safeParse(safeParseJson(rawText));
    if (!parsed.success) return fallbackChatRoute(message);

    const originStopId =
      parsed.data.originStopId && STOP_ID_SET.has(parsed.data.originStopId)
        ? parsed.data.originStopId
        : null;
    const destinationStopId =
      parsed.data.destinationStopId && STOP_ID_SET.has(parsed.data.destinationStopId)
        ? parsed.data.destinationStopId
        : null;
    const recommendedRouteId =
      parsed.data.recommendedRouteId && VALID_ROUTE_IDS.has(parsed.data.recommendedRouteId)
        ? parsed.data.recommendedRouteId
        : 'opt-brt';

    return {
      reply: parsed.data.reply,
      language: parsed.data.language,
      originStopId,
      destinationStopId,
      recommendedRouteId,
      recommendedMode: parsed.data.recommendedMode ?? 'BRT',
      source: 'gemini_live',
      model: MODEL,
    };
  } catch {
    return fallbackChatRoute(message);
  }
}

export async function runAnalyzePhoto(
  imageBase64: string | undefined,
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | undefined,
  note: string,
  locationLabel?: string
): Promise<AnalyzePhotoResponse> {
  const ai = getClient();
  if (!ai) return fallbackPhoto(note, locationLabel);

  try {
    const contentBlocks: Array<
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = [];

    if (imageBase64 && mimeType) {
      const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
      contentBlocks.push({
        type: 'image',
        mime_type: mimeType,
        data: cleanBase64,
      });
    }

    contentBlocks.push({
      type: 'text',
      text: `Classify this Karachi road/transit hazard report for commuters. Location: "${locationLabel || 'Karachi corridor'}". Commuter note: "${note || 'None'}".`,
    });

    const interaction = await withAbortTimeout((signal) =>
      ai.interactions.create(
        {
          model: MODEL,
          input: contentBlocks,
          generation_config: {
            thinking_level: 'minimal',
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: photoJsonSchema,
          },
          store: false,
        },
        { signal }
      )
    );

    const rawText = interaction.output_text?.trim() || '{}';
    const parsed = PhotoOutputSchema.safeParse(safeParseJson(rawText));
    if (!parsed.success) return fallbackPhoto(note, locationLabel);

    return {
      category: parsed.data.category,
      severity: parsed.data.severity,
      aiSummary: parsed.data.aiSummary.slice(0, 110),
      confidence: parsed.data.confidence,
      source: 'gemini_live',
      model: MODEL,
    };
  } catch {
    return fallbackPhoto(note, locationLabel);
  }
}

export function fallbackChatRoute(message: string): ChatRouteResponse {
  const q = message.toLowerCase();
  const isUrdu = /[\u0600-\u06FF]/.test(message);

  if (isUrdu) {
    const mentionsClifton = message.includes('کلفٹن') || q.includes('clifton');
    return {
      reply: mentionsClifton
        ? 'گلشن سے کلفٹن جانے کے لیے پیپلز بس یا شاہراہِ فیصل سے R10 بہتر ہے (تقریباً 80–120 روپے، 40 منٹ)۔ اگر بارش کا پانی ہو تو مرکزی بس کوریڈور استعمال کریں۔'
        : 'جی، لسبیلہ کے قریب ہلکا ٹریفک الرٹ ہے، اس لیے گرین لائن کا اپنا ٹریک بہتر ہے (تقریباً 55 روپے، ~32 منٹ میں صدر تک رسائی)۔',
      language: 'ur',
      originStopId: mentionsClifton ? 'gulshan-nipa' : 'nazimabad-1',
      destinationStopId: mentionsClifton ? 'clifton-teen-talwar' : 'saddar',
      recommendedRouteId: mentionsClifton ? 'opt-peoples' : 'opt-brt',
      recommendedMode: mentionsClifton ? 'PeoplesBus' : 'BRT',
      source: 'cached_preview',
      model: 'deterministic-fallback',
    };
  }

  const isEnglish =
    /\b(cheapest|fastest|best route|how to go|take me|please|recommend|from|bus to)\b/.test(q) &&
    !/\b(se|mein|tak|hai|kya|sabse|sasta|jaldi|tareeqa|jaun|jana|kaunsa|batao)\b/.test(q);

  const toClifton = q.includes('clifton') || q.includes('dolmen') || q.includes('teen talwar');
  const fromGulshan = q.includes('gulshan') || q.includes('nipa');
  const fromVenue = q.includes('naya nazimabad') || q.includes('it park') || q.includes('codestorm');

  if (toClifton && fromGulshan) {
    return {
      reply: isEnglish
        ? 'From Gulshan/NIPA to Clifton, take Peoples Bus R2 toward Shahrah-e-Faisal or transfer to R10 at Numaish/Saddar (PKR 50–120, ~42 mins). Avoid Guru Mandir surface lanes if waterlogged.'
        : 'Gulshan se Clifton ke liye Peoples Bus R2 aur phir Shahrah-e-Faisal se R10 best hai (PKR 50–120, ~42 mins). Rickshaw/car se kaafi sasta aur traffic se safe rahega.',
      language: isEnglish ? 'en' : 'roman_ur',
      originStopId: 'gulshan-nipa',
      destinationStopId: q.includes('dolmen') ? 'dolmen-clifton' : 'clifton-teen-talwar',
      recommendedRouteId: 'opt-peoples',
      recommendedMode: 'PeoplesBus',
      source: 'cached_preview',
      model: 'deterministic-fallback',
    };
  }

  if (fromVenue) {
    return {
      reply: isEnglish
        ? 'From Naya Nazimabad IT Park, take the feeder to Board Office and hop on Green Line BRT south toward Numaish & Saddar (PKR 15–55, ~34 mins, 0% jam penalty).'
        : 'Naya Nazimabad IT Park se Board Office feeder lein, phir Green Line BRT se seedha Numaish/Saddar jayein (PKR 15–55, ~34 mins). Dedicated track hone ki wajah se traffic se bachat hogi.',
      language: isEnglish ? 'en' : 'roman_ur',
      originStopId: 'naya-nazimabad',
      destinationStopId: toClifton ? 'dolmen-clifton' : 'saddar',
      recommendedRouteId: 'opt-brt',
      recommendedMode: 'BRT',
      source: 'cached_preview',
      model: 'deterministic-fallback',
    };
  }

  if (toClifton) {
    return {
      reply: isEnglish
        ? 'Take Green Line BRT to Numaish, then connect via Peoples Bus R10 straight to Teen Talwar / Dolmen Mall Clifton (PKR 50–120).'
        : 'Numaish tak Green Line BRT lein, phir wahan se Peoples Bus R10 seedha Teen Talwar aur Dolmen Mall Clifton jayegi (PKR 50–120).',
      language: isEnglish ? 'en' : 'roman_ur',
      originStopId: 'numaish',
      destinationStopId: q.includes('dolmen') ? 'dolmen-clifton' : 'clifton-teen-talwar',
      recommendedRouteId: 'opt-peoples',
      recommendedMode: 'PeoplesBus',
      source: 'cached_preview',
      model: 'deterministic-fallback',
    };
  }

  return {
    reply: isEnglish
      ? 'Take Green Line BRT from Nazimabad No. 1 to Numaish (PKR 15–55), then a short feeder to Saddar (~32 mins total). Dedicated BRT lane bypasses the Lasbela jam.'
      : 'Aap Nazimabad No. 1 se Green Line BRT lein Numaish tak (PKR 15–55), phir short feeder se Saddar ~8 min mein pohonch jayenge. Total ~32 mins — Lasbela traffic se bach jayenge!',
    language: isEnglish ? 'en' : 'roman_ur',
    originStopId: 'nazimabad-1',
    destinationStopId: 'saddar',
    recommendedRouteId: 'opt-brt',
    recommendedMode: 'BRT',
    source: 'cached_preview',
    model: 'deterministic-fallback',
  };
}

export function fallbackPhoto(note: string, locationLabel?: string): AnalyzePhotoResponse {
  const n = (note || '').toLowerCase();
  const loc = locationLabel ? `near ${locationLabel}` : 'on this corridor';
  let category: HazardCategory = 'Traffic';
  let severity: HazardSeverity = 'Medium';
  let aiSummary = `Heavy congestion reported ${loc}; expect 10–15 min slowdown.`.slice(0, 110);

  if (/water|rain|flood|paani|barish|puddle|wet|drain/.test(n)) {
    category = 'Waterlogging';
    severity = 'High';
    aiSummary = `Standing rainwater ${loc}; expect 15–20 min slowdown for rickshaws.`.slice(0, 110);
  } else if (/crowd|bheed|full|rush|queue|jammed|packed/.test(n)) {
    category = 'Crowd';
    severity = 'Low';
    aiSummary = `Heavy boarding queue ${loc}; next coach expected in 4–6 mins.`.slice(0, 110);
  } else if (/block|closed|protest|dig|barrier|construct|accident/.test(n)) {
    category = 'Roadblock';
    severity = 'High';
    aiSummary = `Lane closure reported ${loc}; prefer BRT dedicated track or detour.`.slice(0, 110);
  }

  return {
    category,
    severity,
    aiSummary,
    confidence: 'Medium',
    source: 'cached_preview',
    model: 'deterministic-fallback',
  };
}
