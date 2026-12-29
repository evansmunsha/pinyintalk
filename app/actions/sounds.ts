"use server";

// Server actions of the admin page "Check the sounds".
import { z } from "zod";
import { isMistakeReportAdmin } from "@/lib/admin";
import { logAdmin } from "@/lib/admin-log";
import { rateLimitAllows, rateLimitHit } from "@/lib/db-rate-limit";
import { isMissingTable, NOT_READY } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { clipKey, findOrMakeClip } from "@/lib/speech-clips";
import { APP_PHRASES } from "@/lib/speech-text";

// A new sound costs money, so only this many can be made again in a day.
const REMAKES_PER_DAY = 40;
const phraseSchema = z.string().max(300).refine((speech) => APP_PHRASES.some((phrase) => phrase.speech === speech));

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
