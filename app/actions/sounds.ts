"use server";

// Server actions of the admin page "Check the sounds".
import { z } from "zod";
import { isMistakeReportAdmin } from "@/lib/admin";
import { logAdmin } from "@/lib/admin-log";
import { isSwitchOn } from "@/lib/app-settings";
import { rateLimitAllows, rateLimitHit, rateLimitTake } from "@/lib/db-rate-limit";
import { isMissingTable, NOT_READY } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { clipKey, findOrMakeClip } from "@/lib/speech-clips";
import { APP_PHRASES, spokenText } from "@/lib/speech-text";

// A new sound costs money, so only this many can be made again in a day.
const REMAKES_PER_DAY = 40;
const phraseSchema = z.string().max(300).refine((speech) => APP_PHRASES.some((phrase) => phrase.speech === speech));

const problemSchema = z.object({ text: z.string().trim().min(1).max(300), lang: z.enum(["zh", "en"]), inChat: z.boolean(), status: z.number().int().min(0).max(599), name: z.string().max(60), file: z.string().max(80) });

// A sound did not play on somebody's phone. The real error goes into the Activity log, one time for each phrase and day.
// The words show only when the phrase comes with the app. Words people typed or said to Mei are private, so only the file name shows.
// The answer says if the phone's own voice may speak instead (Admin room, Settings).
export async function soundProblemAction(input: unknown): Promise<boolean> {
  const userId = await requireUserId();
  const parsed = problemSchema.safeParse(input);
  if (!parsed.success) return false;
  const { text, lang, inChat, status, name, file } = parsed.data;
  try {
    const key = clipKey(text, lang);
    // 401 and 429 are not broken sounds: the person signed out, or the daily limit was reached.
    if (status !== 401 && status !== 429 && (await rateLimitTake(`sound-problem:${userId}`, 20, 86_400_000)).allowed && (await rateLimitTake(`sound-problem:${key}`, 1, 86_400_000)).allowed) {
      const known = lang === "zh" ? APP_PHRASES.find((phrase) => phrase.speech === spokenText(text))?.pinyin : undefined;
      const words = [known ?? "Private words", inChat ? "/api/voice/speak" : "/api/voice/clip", `file tts/${key.slice(0, 12)}`, status ? `answer ${status}` : name, file].filter(Boolean);
      await logAdmin("A sound did not play", words.join(" · "));
    }
    return await isSwitchOn("phoneVoice");
  } catch (error) {
    console.error("[sounds] could not write the problem down:", error instanceof Error ? error.name : "unknown");
    return false;
  }
}

// Saves what the admin heard. Learners do not hear a wrong sound any more, until it is made again.
export async function checkSoundAction(input: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  const userId = await requireUserId();
  if (!(await isMistakeReportAdmin(userId))) return { ok: false, error: "You are not allowed to do that." };
  const parsed = z.object({ speech: phraseSchema, verdict: z.enum(["good", "wrong"]) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "This phrase could not be found." };
  const { speech, verdict } = parsed.data;
  const key = clipKey(speech, "zh");
  try {
    await prisma.soundCheck.upsert({ where: { key }, create: { key, text: speech, verdict }, update: { verdict } });
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[sounds] could not save:", error);
    return { ok: false, error: "This could not be saved. Please try again." };
  }
  return { ok: true };
}

// Makes ONE sound again. The page calls it one time for each phrase and waits for the answer, so two never run together.
// The old file is not deleted, because old chats with Mei may still use it.
export async function remakeSoundAction(input: unknown): Promise<{ ok: true; remadeAt: string } | { ok: false; error: string }> {
  const userId = await requireUserId();
  if (!(await isMistakeReportAdmin(userId))) return { ok: false, error: "You are not allowed to do that." };
  const parsed = z.object({ speech: phraseSchema }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "This phrase could not be found." };
  const { speech } = parsed.data;
  const key = clipKey(speech, "zh");
  const dayKey = `sound-remake:${userId}`;
  try {
    // Before the database push nothing is made, because the answer could not be saved.
    await prisma.soundCheck.findUnique({ where: { key }, select: { key: true } });
    if (!(await rateLimitAllows(dayKey, REMAKES_PER_DAY))) return { ok: false, error: `You can make ${REMAKES_PER_DAY} sounds again in a day. Please go on tomorrow.` };
    // Counted before it is made, so a problem can never use the voice without an end.
    await rateLimitHit(dayKey, 24 * 60 * 60 * 1000);

    const answer = await findOrMakeClip(speech, "zh", true);
    if ("problem" in answer) {
      const body = (await answer.problem.json().catch(() => ({}))) as { error?: string };
      return { ok: false, error: body.error ?? "The sound could not be made. Please try again." };
    }
    const remadeAt = new Date();
    await prisma.soundCheck.upsert({ where: { key }, create: { key, text: speech, verdict: "new", remadeAt }, update: { verdict: "new", remadeAt } });
    await logAdmin("Sound made again", APP_PHRASES.find((phrase) => phrase.speech === speech)?.pinyin ?? "");
    return { ok: true, remadeAt: remadeAt.toISOString() };
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[sounds] could not make the sound again:", error);
    return { ok: false, error: "The sound could not be made. Please try again." };
  }
}
