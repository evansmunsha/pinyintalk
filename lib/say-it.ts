import { LIMITS } from "@/lib/config";
import type { Part } from "@/lib/useMeiVoice";
import { chineseThenEnglish } from "@/lib/voice-parts";

// "Say it": the person speaks, and the words come up at once. These parts are used on the phone and on the server.

export type SayLanguage = "zh" | "en";

/** One word: pinyin and its English meaning. "zh" is hidden text, only for the sound. Never show it. */
export type SayWord = { py: string; en: string; zh?: string };

export type SayEntry = { id: string; language: SayLanguage; words: SayWord[]; english: string; time: { py: string; en: string } };

// The one limit of Say it is LIMITS.sayItLetters: that many Chinese signs in one sentence. One sign is at most six letters of
// pinyin and a space, and about six letters of English. So a sentence that Say it took always fits in the box and in History.
export const SAY_PINYIN_MAX = LIMITS.sayItLetters * 7;
export const SAY_ENGLISH_MAX = LIMITS.sayItLetters * 7;

export const SAY_LANGUAGES: Record<SayLanguage, { py: string; en: string }> = {
  zh: { py: "Zhōngwén", en: "Chinese" },
  en: { py: "Yīngwén", en: "English" },
};

export const SAY_IT = { py: "Shuō yi shuō", en: "Say it" };

/** What Mei reads for one sentence, in Say it and in its History: the Chinese, then the English. An English sentence is read once. */
export function sayVoiceParts(entry: { language: SayLanguage; words: SayWord[]; english: string }, englishAfter: boolean, follow: string): Part[] {
  if (entry.language === "en") return entry.english.trim() ? [{ text: entry.english, lang: "en" }] : [];
  if (entry.words.length === 0) return [];
  const chinese: Part = { text: entry.words.map((word) => word.py).join(" "), lang: "zh", speechText: entry.words.map((word) => word.zh ?? word.py).join(""), follow };
  return chineseThenEnglish(chinese, entry.english, englishAfter);
}

// Reads the saved words from the database again.
export function readWords(value: unknown): SayWord[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const { py, en, zh } = (item ?? {}) as Partial<SayWord>;
    return typeof py === "string" ? [{ py, en: typeof en === "string" ? en : "", ...(typeof zh === "string" ? { zh } : {}) }] : [];
  });
}
