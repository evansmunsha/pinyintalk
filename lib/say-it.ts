import { LIMITS } from "@/lib/config";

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

/** The whole sentence for the voice of Mei. */
export const sayVoice = (entry: { language: SayLanguage; words: SayWord[]; english: string }) =>
  entry.language === "zh"
    ? { text: entry.words.map((word) => word.py).join(" "), lang: "zh" as const, speechText: entry.words.map((word) => word.zh ?? word.py).join("") }
    : { text: entry.english, lang: "en" as const };

// Reads the saved words from the database again.
export function readWords(value: unknown): SayWord[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const { py, en, zh } = (item ?? {}) as Partial<SayWord>;
    return typeof py === "string" ? [{ py, en: typeof en === "string" ? en : "", ...(typeof zh === "string" ? { zh } : {}) }] : [];
  });
}
