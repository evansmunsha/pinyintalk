import { NextResponse } from "next/server";
import { GEMINI_LISTEN_MODEL } from "@/lib/ai/config";
import { LIMITS } from "@/lib/config";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { aiErrorResponse } from "@/lib/gemini";
import { checkSaid } from "@/lib/say-it-check";
import { bumpMeiUsage, meiRemaining } from "@/lib/usage";
import { voiceUserId } from "@/lib/voiceAuth";

const MAX_BYTES = 2 * 1024 * 1024; // 50 seconds of 16kHz mono WAV is about 1.6 MB

// "Check with Mei" in Say it. The recording comes only after a tap, goes to the listener, and is never saved.
// It uses the same daily number as the messages with Mei (lib/usage.ts).
export async function POST(request: Request) {
  const userId = await voiceUserId();
  if (!userId) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const limit = await rateLimitTake(`voice-listen:${userId}`, 15, 60_000);
  if (!limit.allowed) return NextResponse.json({ error: "Too many recordings. Please try again in a moment." }, { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } });
  if ((await meiRemaining(userId)) <= 0) return NextResponse.json({ error: "No checks left today. Come back tomorrow!", remaining: 0 }, { status: 429 });

  const file = (await request.formData().catch(() => null))?.get("audio");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_BYTES || file.type !== "audio/wav") return NextResponse.json({ error: "Invalid recording." }, { status: 400 });
  try {
    const result = await checkSaid(Buffer.from(await file.arrayBuffer()).toString("base64"));
    // The same rule as in the talk with Mei: when she is not sure it is free, but after many times in a day it counts.
    const free = !result?.sure && (await rateLimitTake(`voice-unsure:${userId}`, LIMITS.meiDailyMessages, 86_400_000)).allowed;
    const remaining = free ? await meiRemaining(userId) : await bumpMeiUsage(userId);
    if (!result) return NextResponse.json({ error: "I did not hear you. Speak a little louder and closer, then say it again.", remaining }, { status: 422 });
    return NextResponse.json({ ...result, remaining });
  } catch (error) {
    return aiErrorResponse("say-it/check", GEMINI_LISTEN_MODEL, error);
  }
}
