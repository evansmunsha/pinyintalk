"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isSuspended } from "@/lib/account-state";
import { LIMITS } from "@/lib/config";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { ifReady, isMissingTable, NOT_READY } from "@/lib/new-tables";
import { stripHanzi } from "@/lib/pinyin";
import prisma from "@/lib/prisma";
import type { SayWord } from "@/lib/say-it";
import { translateSentence } from "@/lib/say-it-lookup";
import { meaningsOf } from "@/lib/word-meanings";
import { requireUserId } from "@/lib/session";

// The server side of "Say it". It gets only words. The recording for "Check with Mei" goes to app/api/say-it/check and is never saved.

type Finished = { ok: true; words: SayWord[]; english: string; /** "full": there are 500 already. "off": the table is not there yet. */ saved: "yes" | "full" | "off"; /** The saved sentence in History. */ entryId: string | null };
type Result = { ok: true } | { ok: false; error: string };

// A very long word (noise, or a web address read aloud) is cut, so it never stops the whole sentence.
const cut = (max: number) => z.string().transform((text) => stripHanzi(text).slice(0, max));
const entry = z.string().min(1).max(60);
const wordList = z.array(z.object({ py: cut(80), en: cut(120), zh: z.string().max(40).optional() })).max(LIMITS.sayItLetters);
const spoken = z.object({
  language: z.enum(["zh", "en"]),
  text: z.string().trim().min(1).max(LIMITS.sayItLetters),
  words: wordList,
  /** The person went on with a sentence that is saved already. Then the same line in History changes. */
  entryId: entry.nullish(),
});

// Called when the sentence is finished: finds the meanings the app does not know, and saves the sentence in History.
export async function finishSayItAction(input: z.input<typeof spoken>): Promise<Finished | { ok: false; error: string }> {
  const userId = await requireUserId();
  const parsed = spoken.safeParse(input);
  if (!parsed.success) return { ok: false, error: "This sentence is too long. Say a shorter one." };
  const { language, text, words, entryId } = parsed.data;
  try {
    if (await isSuspended(userId)) return { ok: false, error: "This account is suspended." };
    if (!(await rateLimitTake(`say-it:${userId}`, LIMITS.sayItPerDay, 86_400_000)).allowed) {
      return { ok: false, error: `You can save ${LIMITS.sayItPerDay} sentences a day. Come back tomorrow.` };
    }
    let english = language === "en" ? text : "";
    let full = words;
    if (language === "zh") {
      // Two separate questions: when one goes wrong, the other answer is still there.
      const unknown = words.flatMap((word) => (word.zh && !word.en ? [word.zh] : []));
      const [sentence, meanings] = await Promise.all([
        translateSentence(text).catch((error) => {
          console.error("[say it] no English sentence:", error instanceof Error ? error.name : "unknown");
          return "";
        }),
        meaningsOf(userId, unknown),
      ]);
      english = sentence;
      full = words.map((word) => (word.en || !word.zh ? word : { ...word, en: meanings.get(word.zh) ?? "" }));
    }
    return { ok: true, words: full, english, ...(await save(userId, language, full, english, entryId ?? null)) };
  } catch (error) {
    console.error("[say it] could not finish:", error instanceof Error ? error.name : "unknown");
    return { ok: false, error: "The meanings could not load. Please try again." };
  }
}

async function save(userId: string, language: string, words: SayWord[], english: string, entryId: string | null): Promise<Pick<Finished, "saved" | "entryId">> {
  try {
    // Permission check: only the person's own sentence changes.
    if (entryId && (await prisma.sayItEntry.updateMany({ where: { id: entryId, userId }, data: { words, english } })).count) {
      // New words were added, so it is not the version Mei checked any more.
      await ifReady(() => prisma.$executeRaw`UPDATE "SayItEntry" SET "checkedAt" = NULL WHERE "id" = ${entryId} AND "userId" = ${userId}`, 0);
      revalidatePath("/history");
      return { saved: "yes", entryId };
    }
    if ((await prisma.sayItEntry.count({ where: { userId } })) >= LIMITS.sayItEntries) return { saved: "full", entryId: null };
    const { id } = await prisma.sayItEntry.create({ data: { userId, language, words, english }, select: { id: true } });
    revalidatePath("/history");
    return { saved: "yes", entryId: id };
  } catch (error) {
    // Before the database push everything else works. Only saving is off.
    if (!isMissingTable(error)) console.error("[say it] could not save:", error instanceof Error ? error.name : "unknown");
    return { saved: "off", entryId: null };
  }
}

const checked = z.object({ entryId: entry, words: wordList.min(1), english: cut(600) });

// After "Check with Mei": the words Mei heard take the place of the guess of the phone, also in History.
export async function saveCheckedAction(input: unknown): Promise<Result> {
  const userId = await requireUserId();
  const parsed = checked.safeParse(input);
  if (!parsed.success) return { ok: false, error: "This could not be saved. Please try again." };
  const { entryId, words, english } = parsed.data;
  try {
    // Permission check: only the person's own sentence.
    const { count } = await prisma.sayItEntry.updateMany({ where: { id: entryId, userId }, data: { words, english } });
    // Before the database push only the small mark "Checked by Mei" is missing.
    if (count) await ifReady(() => prisma.$executeRaw`UPDATE "SayItEntry" SET "checkedAt" = (NOW() AT TIME ZONE 'UTC') WHERE "id" = ${entryId} AND "userId" = ${userId}`, 0);
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[say it] could not save the checked words:", error instanceof Error ? error.name : "unknown");
    return { ok: false, error: "This could not be saved. Please try again." };
  }
  revalidatePath("/history");
  return { ok: true };
}

// Deletes one sentence, or all sentences of this person. Without an id it is all of them.
export async function deleteSayItAction(id?: string): Promise<Result> {
  const userId = await requireUserId();
  const parsed = entry.optional().safeParse(id);
  if (!parsed.success) return { ok: false, error: "This could not be found." };
  try {
    // Permission check: only the person's own sentences.
    await prisma.sayItEntry.deleteMany({ where: { userId, ...(parsed.data ? { id: parsed.data } : {}) } });
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[say it] could not delete:", error instanceof Error ? error.name : "unknown");
    return { ok: false, error: "This could not be deleted. Please try again." };
  }
  revalidatePath("/history");
  return { ok: true };
}
