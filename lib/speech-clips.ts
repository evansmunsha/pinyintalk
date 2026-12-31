import "server-only";
import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { GEMINI_TTS_MODEL } from "@/lib/ai/config";
import { aiErrorResponse } from "@/lib/gemini";
import { ifReady } from "@/lib/new-tables";
import { isMistakeReportAdmin } from "@/lib/admin";
import { logAdmin } from "@/lib/admin-log-write";
import { dayKey, startOfToday } from "@/lib/app-day";
import { rateLimitGiveBack, rateLimitTake } from "@/lib/db-rate-limit";
import { PLANS_HINT } from "@/lib/plans";
import { limitsOf, maySeePlans } from "@/lib/subscriptions";
import prisma from "@/lib/prisma";
import { spokenText } from "@/lib/speech-text";
import { readAudio, saveAudio } from "@/lib/storage";
import { generateSpeech, speechCacheKey, speechCachePath, type SpeakLang } from "@/lib/voice";

// Mei's voice clips. Each clip is made one time, saved in the audio store, and used again by everybody.
// A clip that is made again gets a new file name. The old file is never deleted, because old chats may still use it.

// How long to wait while another request makes the same clip. Waiting costs server time, so keep it short.
const CACHE_WAIT_MS = 30_000;
const GENERATION_LEASE_MS = 5 * 60_000;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export type Clip = { key: string; path: string; wav: Buffer; made: boolean };
export type ClipAnswer = { clip: Clip } | { problem: Response };

function isCompleteWav(data: Buffer) {
  return data.length > 44 &&
    data.toString("ascii", 0, 4) === "RIFF" &&
    data.toString("ascii", 8, 12) === "WAVE" &&
    data.readUInt32LE(4) + 8 === data.length;
}

export const clipKey = (text: string, lang: SpeakLang) => speechCacheKey(lang === "zh" ? spokenText(text) : text, lang, false);

// Where the newest file of this clip is, and whether the admin marked it as wrong. It does not read the file.
export async function whereIsClip(text: string, lang: SpeakLang) {
  const key = clipKey(text, lang);
  const [row, check] = await Promise.all([
    prisma.speechClip.findUnique({ where: { cacheKey: key }, select: { audioPath: true } }),
    ifReady(() => prisma.soundCheck.findUnique({ where: { key }, select: { verdict: true } }), null),
  ]);
  const path = row?.audioPath ?? speechCachePath(lang === "zh" ? spokenText(text) : text, lang, false);
  return { key, path, wrong: check?.verdict === "wrong" };
}

export async function readClip(path: string): Promise<Buffer | null> {
  const saved = await readAudio(path);
  return saved && isCompleteWav(saved) ? saved : null;
}

function retryAfterMs(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  const retry = /retry in\s+(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/i.exec(message);
  if (!retry) return null;
  const milliseconds = ((Number(retry[1]) || 0) * 3600 + (Number(retry[2]) || 0) * 60 + (Number(retry[3]) || 0)) * 1000;
  return milliseconds > 0 ? milliseconds : null;
}

function quotaResponse(blockedUntil: Date) {
  const retrySeconds = Math.max(1, Math.ceil((blockedUntil.getTime() - Date.now()) / 1000));
  return NextResponse.json(
    { error: "Mei's voice is temporarily unavailable because the daily voice limit was reached. Please try again later." },
    { status: 429, headers: { "Retry-After": String(retrySeconds) } },
  );
}

// Counts one new clip for a person, before it is made. Playing a saved clip never comes here. The day starts at midnight in Zambia, and the
// admin has no limit. Gives the answer to send back when the limit of the day is reached, or how to take the count away again.
async function takeNewClip(userId: string): Promise<{ problem: Response } | { giveBack: () => Promise<void> }> {
  if (await isMistakeReportAdmin(userId)) return { giveBack: async () => undefined };
  const key = `new-clips:${userId}:${dayKey()}`;
  const { newClips } = await limitsOf(userId);
  const { allowed, count } = await rateLimitTake(key, newClips, 86_400_000);
  if (allowed) return { giveBack: () => rateLimitGiveBack(key) };
  if (count === newClips + 1) {
    const person = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
    await logAdmin("Voice clip limit reached", `${person?.name ?? "Somebody"}: ${newClips} new sounds today`);
  }
  const tomorrow = Math.max(60, Math.ceil((startOfToday().getTime() + 86_400_000 - Date.now()) / 1000));
  return { problem: NextResponse.json({ error: `${CLIP_LIMIT}${(await maySeePlans(userId)) ? PLANS_HINT : ""}` }, { status: 429, headers: { "Retry-After": String(tomorrow) } }) };
}
const CLIP_LIMIT = "You heard many new sounds today. Saved sounds still play. New ones come back tomorrow.";

// Gives the saved clip, or makes it. With "again" it is made new, also when a saved clip exists.
// "makerId" is the person who taps. A new clip counts for that person.
export async function findOrMakeClip(text: string, lang: SpeakLang, again = false, makerId: string | null = null): Promise<ClipAnswer> {
  const spoken = lang === "zh" ? spokenText(text) : text;
  const key = speechCacheKey(spoken, lang, false);
  const firstPath = speechCachePath(spoken, lang, false);
  const startedWaiting = Date.now();
  let clipId = "";
  let oldPath: string | null = null;

  for (;;) {
    let row = await prisma.speechClip.findUnique({ where: { cacheKey: key } });
    oldPath = row?.audioPath ?? null;
    if (!again) {
      const path = oldPath ?? firstPath;
      const wav = await readClip(path);
      if (wav) return { clip: { key, path, wav, made: false } };
    }

    const blocked = await prisma.geminiVoiceUsage.findFirst({
      where: { blockedUntil: { gt: new Date() } },
      orderBy: { blockedUntil: "desc" },
      select: { blockedUntil: true },
    });
    if (blocked?.blockedUntil) return { problem: quotaResponse(blocked.blockedUntil) };

    // Only one request makes a clip. The others wait for it.
    const staleBefore = new Date(Date.now() - GENERATION_LEASE_MS);
    if (!row) {
      try {
        row = await prisma.speechClip.create({ data: { cacheKey: key, text: spoken, lang, status: "generating" } });
        clipId = row.id;
        break;
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") continue;
        throw error;
      }
    }
    const claim = await prisma.speechClip.updateMany({
      where: { id: row.id, OR: [{ status: { in: ["failed", "ready"] } }, { status: "generating", updatedAt: { lt: staleBefore } }] },
      data: { status: "generating" },
    });
    if (claim.count > 0) {
      clipId = row.id;
      break;
    }
    if (Date.now() - startedWaiting >= CACHE_WAIT_MS) {
      return { problem: NextResponse.json({ error: "This voice clip is still being prepared. Please try again shortly." }, { status: 503, headers: { "Retry-After": "2" } }) };
    }
    await sleep(1500);
  }

  // An older clip stays usable when making the new one fails.
  const giveUp = () => prisma.speechClip.update({ where: { id: clipId }, data: { status: oldPath ? "ready" : "failed" } });
  let giveBack = async () => {};
  const day = dayKey();
  let wav: Buffer;
  try {
    if (makerId) {
      const taken = await takeNewClip(makerId);
      if ("problem" in taken) {
        await giveUp();
        return taken;
      }
      giveBack = taken.giveBack;
    }
    const usage = await prisma.geminiVoiceUsage.upsert({
      where: { day },
      create: { day, count: 1 },
      update: { count: { increment: 1 } },
      select: { count: true },
    });
    console.log(`[voice] Gemini voice calls today: ${usage.count}`);
    wav = await generateSpeech(spoken, lang);
  } catch (error) {
    await Promise.all([giveUp(), giveBack()]);
    const retryMs = retryAfterMs(error);
    const message = error instanceof Error ? error.message : String(error);
    if (retryMs && /429|quota|rate limit|RESOURCE_EXHAUSTED/i.test(message)) {
      const blockedUntil = new Date(Date.now() + retryMs);
      await prisma.geminiVoiceUsage.upsert({ where: { day }, create: { day, count: 0, blockedUntil }, update: { blockedUntil } });
      return { problem: quotaResponse(blockedUntil) };
    }
    return { problem: aiErrorResponse("voice/speak", GEMINI_TTS_MODEL, error) };
  }

  try {
    const path = await saveAudio(again ? `tts/${key}-${Date.now().toString(36)}.wav` : firstPath, wav);
    await prisma.speechClip.update({ where: { id: clipId }, data: { audioPath: path, status: "ready" } });
    return { clip: { key, path, wav, made: true } };
  } catch (error) {
    await Promise.all([giveUp(), giveBack()]);
    console.error("[voice] could not save the new clip:", error);
    return { problem: NextResponse.json({ error: "Could not save this voice clip." }, { status: 500 }) };
  }
}

// Saved clips start with about a third of a second of silence. That feels slow after a tap.
// This cuts the silence down for playing. The saved file itself never changes. A little silence stays,
// because some phones and headphones swallow the first moment of a sound.
export function withoutSilence(wav: Buffer): Buffer {
  try {
    let at = 12;
    let format: { channels: number; rate: number; bits: number; kind: number } | null = null;
    let sound: Buffer | null = null;
    while (at + 8 <= wav.length) {
      const id = wav.toString("ascii", at, at + 4);
      const size = wav.readUInt32LE(at + 4);
      if (id === "fmt ") format = { kind: wav.readUInt16LE(at + 8), channels: wav.readUInt16LE(at + 10), rate: wav.readUInt32LE(at + 12), bits: wav.readUInt16LE(at + 22) };
      if (id === "data") { sound = wav.subarray(at + 8, Math.min(wav.length, at + 8 + size)); break; }
      at += 8 + size + (size % 2);
    }
    if (!format || !sound || format.kind !== 1 || format.channels !== 1 || format.bits !== 16) return wav;
    const samples = Math.floor(sound.length / 2);
    const step = Math.floor(format.rate / 200);
    const loud: number[] = [];
    for (let start = 0; start < samples; start += step) {
      let most = 0;
      for (let i = start; i < Math.min(samples, start + step); i++) most = Math.max(most, Math.abs(sound.readInt16LE(i * 2)));
      loud.push(most);
    }
    // Very low, so a soft first sound like "x", "sh" or "h" is never cut.
    const limit = Math.max(...loud) * 0.008;
    const first = loud.findIndex((value) => value > limit);
    const last = loud.findLastIndex((value) => value > limit);
    if (first < 0) return wav;
    const from = Math.max(0, first * step - Math.floor(format.rate * 0.09));
    const to = Math.min(samples, (last + 1) * step + Math.floor(format.rate * 0.2));
    const kept = sound.subarray(from * 2, to * 2);
    const header = Buffer.alloc(44);
    header.write("RIFF", 0);
    header.writeUInt32LE(36 + kept.length, 4);
    header.write("WAVEfmt ", 8);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20);
    header.writeUInt16LE(1, 22);
    header.writeUInt32LE(format.rate, 24);
    header.writeUInt32LE(format.rate * 2, 28);
    header.writeUInt16LE(2, 32);
    header.writeUInt16LE(16, 34);
    header.write("data", 36);
    header.writeUInt32LE(kept.length, 40);
    return Buffer.concat([header, kept]);
  } catch {
    return wav;
  }
}
