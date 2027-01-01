"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { detectHints } from "@/lib/hints";
import { phraseProblem } from "@/lib/phrase-limit";
import { nextSchedule } from "@/lib/srs";
import { HANZI_ONLY } from "@/lib/pinyin";

const hasHanzi = (s: string) => /[\u3400-\u9fff]/.test(s);

const phraseSchema = z.object({
  pinyin: z.string().trim().min(1, "Type the phrase in pinyin").max(120)
    .refine((s) => !hasHanzi(s), "Please type pinyin, not Chinese characters"),
  meaning: z.string().trim().min(1, "Add the meaning").max(200),
  note: z.string().trim().max(300).optional(),
  speechText: z.string().trim().max(80).regex(HANZI_ONLY).optional(),
});

export type ActionResult = { ok: true } | { ok: false; error: string };

function hintKeyFor(pinyin: string) {
  return detectHints(pinyin)[0]?.key ?? null;
}

export async function addPhraseAction(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = phraseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const d = parsed.data;

  const exists = await prisma.phrase.findFirst({
    where: { userId, pinyin: { equals: d.pinyin, mode: "insensitive" } },
    select: { id: true },
  });
  if (exists) return { ok: false, error: "You already have this phrase" };

  const full = await phraseProblem(userId);
  if (full) return { ok: false, error: full };

  await prisma.phrase.create({
    data: {
      userId,
      pinyin: d.pinyin,
      meaning: d.meaning,
      note: d.note || null,
      speechText: d.speechText || null,
      hintKey: hintKeyFor(d.pinyin),
    },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updatePhraseAction(id: string, input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = phraseSchema.omit({ speechText: true }).safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const d = parsed.data;
  const current = await prisma.phrase.findFirst({ where: { id, userId }, select: { pinyin: true } });
  if (!current) return { ok: false, error: "This phrase was not found" };
  await prisma.phrase.updateMany({
    where: { id, userId },
    data: {
      // The hidden audio text belongs to the old words. Clear it when the words change.
      ...(current.pinyin === d.pinyin ? {} : { speechText: null }),
      pinyin: d.pinyin, meaning: d.meaning, note: d.note || null, hintKey: hintKeyFor(d.pinyin),
    },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deletePhraseAction(id: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = z.string().min(1).safeParse(id);
  if (!parsed.success) return { ok: false, error: "Invalid phrase" };
  await prisma.phrase.deleteMany({ where: { id: parsed.data, userId } });
  revalidatePath("/", "layout");
  return { ok: true };
}

// Called after each review answer. Wrong answers come back in 1 day.
// The page sends an answer again when it got no reply. "key" is different for each answer, so the same one is never counted twice.
export async function recordAnswerAction(id: string, correct: boolean, key: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = z.object({ id: z.string().min(1), correct: z.boolean(), key: z.string().min(8).max(60) }).safeParse({ id, correct, key });
  if (!parsed.success) return { ok: false, error: "Invalid answer" };

  const phrase = await prisma.phrase.findFirst({ where: { id: parsed.data.id, userId } });
  if (!phrase) return { ok: false, error: "Phrase not found" };

  const { intervalDays, nextReviewAt } = nextSchedule(correct, phrase.intervalDays);
  try {
    // Both or nothing: the key is remembered for a day, and the answer is counted.
    await prisma.$transaction([
      prisma.authRateLimit.create({ data: { key: `review-answer:${userId}:${parsed.data.key}`, count: 1, resetAt: new Date(Date.now() + 86_400_000) }, select: { id: true } }),
      prisma.phrase.update({
        where: { id: phrase.id },
        data: {
          intervalDays,
          nextReviewAt,
          correctCount: { increment: correct ? 1 : 0 },
          wrongCount: { increment: correct ? 0 : 1 },
        },
      }),
    ]);
  } catch (error) {
    // This key is known, so the answer was counted before and only the reply was lost.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return { ok: true };
    throw error;
  }
  return { ok: true };
}
