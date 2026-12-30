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
import { lookUpSentence } from "@/lib/say-it-lookup";
import { requireUserId } from "@/lib/session";

// The server side of "Say it". It gets only words. The recording never comes here.

type Finished = { ok: true; words: SayWord[]; english: string; /** "full": there are 500 already. "off": the table is not there yet. */ saved: "yes" | "full" | "off" };
type Result = { ok: true } | { ok: false; error: string };

const spoken = z.object({
  language: z.enum(["zh", "en"]),
  text: z.string().trim().min(1).max(LIMITS.sayItLetters),
  words: z.array(z.object({ py: z.string().max(80).transform(stripHanzi), en: z.string().max(120).transform(stripHanzi), zh: z.string().max(40).optional() })).max(LIMITS.sayItLetters),
});

// Called once, when the person stops: finds the meanings the app does not know, and saves the sentence in History.
export async function finishSayItAction(input: z.input<typeof spoken>): Promise<Finished | { ok: false; error: string }> {
  const userId = await requireUserId();
  const parsed = spoken.safeParse(input);
  if (!parsed.success) return { ok: false, error: "This sentence is too long. Say a shorter one." };
  const { language, text, words } = parsed.data;
  try {
    if (await isSuspended(userId)) return { ok: false, error: "This account is suspended." };
    if (!(await rateLimitTake(`say-it:${userId}`, LIMITS.sayItPerDay, 86_400_000)).allowed) {
      return { ok: false, error: `You can save ${LIMITS.sayItPerDay} sentences a day. Come back tomorrow.` };
    }
    let english = language === "en" ? text : "";
    let full = words;
    if (language === "zh") {
      const unknown = [...new Set(words.flatMap((word) => (word.zh && !word.en ? [word.zh] : [])))];
      // Without an answer the words stay with their pinyin only.
      const found = await lookUpSentence(text, unknown).catch((error) => {
        console.error("[say it] no meanings:", error instanceof Error ? error.name : "unknown");
        return { english: "", meanings: [] as string[] };
      });
      english = found.english;
      full = words.map((word) => (word.en || !word.zh ? word : { ...word, en: found.meanings[unknown.indexOf(word.zh)] ?? "" }));
    }
    return { ok: true, words: full, english, saved: await save(userId, language, full, english) };
  } catch (error) {
    console.error("[say it] could not finish:", error instanceof Error ? error.name : "unknown");
    return { ok: false, error: "The meanings could not load. Please try again." };
  }
}

async function save(userId: string, language: string, words: SayWord[], english: string): Promise<Finished["saved"]> {
  try {
    if ((await prisma.sayItEntry.count({ where: { userId } })) >= LIMITS.sayItEntries) return "full";
    await prisma.sayItEntry.create({ data: { userId, language, words, english }, select: { id: true } });
    revalidatePath("/history");
    return "yes";
  } catch (error) {
    // Before the database push everything else works. Only saving is off.
    if (!isMissingTable(error)) console.error("[say it] could not save:", error instanceof Error ? error.name : "unknown");
    return "off";
  }
}

// Deletes one sentence, or all sentences of this person. Without an id it is all of them.
export async function deleteSayItAction(id?: string): Promise<Result> {
  const userId = await requireUserId();
  const parsed = z.string().min(1).max(60).optional().safeParse(id);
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
