import { LIMITS } from "@/lib/config";
import type { Part } from "@/lib/useMeiVoice";

// The one place that decides what Mei reads: first the Chinese, then the English of the same sentence.
// Talk, Type, Say it and History all build their play list here. The switch is in Settings, Voice, "English after Chinese".

/** The quiet moment between the Chinese and the English, in milliseconds. */
export const PART_GAP = 400;

/** The name of the English line under words with this name. It gets one grey box while the English plays (FollowLine). */
export const englishLine = (follow: string) => `${follow}:en`;

/** The Chinese, and the English after it. No English, only "I said," or a very long text: then only the Chinese, never an error. */
export function chineseThenEnglish(chinese: Part, english: string, englishAfter: boolean): Part[] {
  const text = english.trim();
  const hasWords = /\p{L}/u.test(text.replace(/^i said\b/i, ""));
  if (!englishAfter || !hasWords || text.length > LIMITS.englishVoiceLetters) return [chinese];
  return [chinese, { text, lang: "en", turnId: chinese.turnId, follow: chinese.follow && englishLine(chinese.follow) }];
}

/** One answer of Mei in Talk, Type or an old talk. */
export const meiParts = (reply: { pinyin: string; speech?: string; english: string }, englishAfter: boolean, turnId: string | undefined, follow: string): Part[] =>
  chineseThenEnglish({ text: reply.pinyin, lang: "zh", speechText: reply.speech, turnId, follow }, reply.english, englishAfter);
