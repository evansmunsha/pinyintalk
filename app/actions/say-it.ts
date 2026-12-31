"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isSuspended } from "@/lib/account-state";
import { LIMITS } from "@/lib/config";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { isMissingTable, NOT_READY } from "@/lib/new-tables";
import { stripHanzi } from "@/lib/pinyin";
import prisma from "@/lib/prisma";
import type { SayWord } from "@/lib/say-it";
import { translateSentence } from "@/lib/say-it-lookup";
import { readSentence } from "@/lib/say-it-sentence";
import { fixNames } from "@/lib/say-it-words";
import { meaningsOf, takeLookups } from "@/lib/word-meanings";
import { requireUserId } from "@/lib/session";

// The server side of "Say it". It gets only words, never a recording.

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

// Called when the sentence is finished. The AI reads the whole sentence once: words, pinyin, meanings and the English. When that does
// not work, the words of the phone stay, and only the missing meanings are looked up. Then the sentence is saved in History.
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
    // One sentence is one of the daily lookups, however many words it has.
    const known = fixNames(text);
    const whole = language === "zh" && (await takeLookups(userId, 1)) ? await readSentence(known) : null;
    if (whole) {
      // A word the AI left without a meaning gets the one the phone found.
      const here = new Map(words.map((word) => [word.zh, word.en]));
      full = whole.words.map((word) => (word.en || !word.zh ? word : { ...word, en: here.get(word.zh) ?? "" }));
      english = whole.english || (await translate(known));
    } else if (language === "zh") {
      // Two separate questions: when one goes wrong, the other answer is still there.
      const unknown = words.flatMap((word) => (word.zh && !word.en ? [word.zh] : []));
      const [sentence, meanings] = await Promise.all([translate(known), meaningsOf(userId, unknown)]);
      english = sentence;
      full = words.map((word) => (word.en || !word.zh ? word : { ...word, en: meanings.get(word.zh) ?? "" }));
    }
    return { ok: true, words: full, english, ...(await save(userId, language, full, english, entryId ?? null)) };
  } catch (error) {
    console.error("[say it] could not finish:", error instanceof Error ? error.name : "unknown");
    return { ok: false, error: "The meanings could not load. Please try again." };
  }
}

const translate = (text: string) =>
  translateSentence(text).catch((error) => {
    console.error("[say it] no English sentence:", error instanceof Error ? error.name : "unknown");
    return "";
  });

async function save(userId: string, language: string, words: SayWord[], english: string, entryId: string | null): Promise<Pick<Finished, "saved" | "entryId">> {
  try {
    // Permission check: only the person's own sentence changes.
    if (entryId && (await prisma.sayItEntry.updateMany({ where: { id: entryId, userId }, data: { words, english } })).count) {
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
