import { NextResponse } from 'next/server';
import { z } from 'zod';
import { KARACHI_STOPS } from '@/data/karachi-routes';
import { runAnalyzePhoto, runChatRoute } from '@/lib/gemini';

export const runtime = 'nodejs';

const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2 MB raw body cap

const RequestSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('chat_route'),
    message: z.string().trim().min(1).max(600),
    currentOriginId: z.string().max(64).optional(),
    currentDestinationId: z.string().max(64).optional(),
    activeHazards: z
      .array(
        z.object({
          category: z.string().max(40),
          severity: z.string().max(20),
          locationLabel: z.string().max(120).optional(),
        })
      )
      .max(12)
      .optional(),
  }),
  z
    .object({
      action: z.literal('analyze_photo'),
      imageBase64: z.string().min(50).max(1_800_000).optional(),
      mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']).optional(),
      note: z.string().max(400).optional(),
      locationLabel: z.string().trim().max(120).optional(),
    })
    .refine(
      (data) => !data.imageBase64 || Boolean(data.mimeType),
      { message: 'mimeType is required when imageBase64 is provided.', path: ['mimeType'] }
    ),
]);

export async function POST(req: Request) {
  const contentLengthHeader = Number(req.headers.get('content-length') ?? '0');
  if (contentLengthHeader > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: 'Payload too large (max 2 MB compressed image).' },
      { status: 413 }
    );
  }

  let body: unknown;
  try {
    const raw = await req.text();
    if (Buffer.byteLength(raw, 'utf8') > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: 'Payload too large (max 2 MB compressed image).' },
        { status: 413 }
      );
    }
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  if (parsed.data.action === 'chat_route') {
    const stopIndex = KARACHI_STOPS.map((s) => `${s.id} (${s.name})`).join(', ');
    const hazards = (parsed.data.activeHazards ?? [])
      .map((h) => `${h.category}/${h.severity} at ${h.locationLabel ?? 'corridor'}`)
      .join('; ');
    const context = `Stops: ${stopIndex}. Current route: ${parsed.data.currentOriginId ?? 'nazimabad-1'} -> ${parsed.data.currentDestinationId ?? 'saddar'}. Active hazards: ${hazards || 'None'}.`;
    const result = await runChatRoute(parsed.data.message, context);
    return NextResponse.json(result);
  }

  const result = await runAnalyzePhoto(
    parsed.data.imageBase64,
    parsed.data.mimeType,
    parsed.data.note ?? '',
    parsed.data.locationLabel
  );
  return NextResponse.json(result);
}
