import "server-only";
import { z } from "zod";
import { CHECK_MAX_OUTPUT_TOKENS, GEMINI_LISTEN_MODEL } from "@/lib/ai/config";
import { LIMITS } from "@/lib/config";
import { FAST_THINKING, getClient } from "@/lib/gemini";
import { stripHanzi } from "@/lib/pinyin";
import type { CheckedSentence, SayWord } from "@/lib/say-it";
import { checkTones, MISHEARD } from "@/lib/tone-analysis";

// "Check with Mei" in Say it: the same listener as in the talk with Mei (lib/voice.ts), with the same strict rules for a beginner.
// Here Mei does not answer. She only says what she heard, word by word.

const RULES = `The audio is a BEGINNER who speaks Mandarin (Putonghua). Beginners pause, start again, and say tones wrongly. There can be noise or other voices: listen only to the main voice.
1. "words": exactly what the learner said, word by word, in order. "pinyin" is the word with tone marks (never Chinese characters). "chinese" is the same word in Chinese characters (for audio only, never shown). "english" is its short, plain meaning, at most 4 words. An English word stays English in "pinyin", with an empty "chinese" and an empty "english". Never invent, complete or improve words. Write "unclear" in "pinyin" for a part you cannot hear. If there is no clear speech, give an empty list.
2. "english": the natural English meaning of the whole sentence.
3. "confidence": be strict. Give 90 or more only when every word is easy to hear. Give less than 60 when you had to guess a word, when a part is unclear, or when the words are strange together. It is much better to doubt than to be wrong.
4. "makesSense": false when a normal person would not say these words in this order.
5. "toneFeedback": one entry for each syllable, in order. "pinyin" has the correct tone mark of that word. "heardTone" is the tone the learner really said, also when it is wrong. Use 0 when you cannot judge it. Never guess. This is an estimate.
Answer ONLY with JSON in the given schema.`;

const SCHEMA = {
  type: "object",
  properties: {
    words: {
      type: "array",
      items: { type: "object", properties: { pinyin: { type: "string" }, chinese: { type: "string" }, english: { type: "string" } }, required: ["pinyin", "chinese", "english"] },
    },
    english: { type: "string" },
    confidence: { type: "integer", description: "0 to 100: how sure you are that every word was really said." },
    makesSense: { type: "boolean" },
    toneFeedback: {
      type: "object",
      properties: {
        summary: { type: "string", description: "One short English sentence about the tones." },
        syllables: {
          type: "array",
          items: {
            type: "object",
            properties: {
              pinyin: { type: "string", description: "One syllable with its correct tone mark." },
              heardTone: { type: "integer", description: "The tone that is really in the recording: 1, 2, 3, 4, or 5 for the light tone. 0 when it cannot be judged." },
              tip: { type: "string", description: "Only when the tone is wrong: how to say it, at most 8 English words. Otherwise empty." },
            },
            required: ["pinyin", "heardTone", "tip"],
          },
        },
      },
      required: ["summary", "syllables"],
    },
  },
  required: ["words", "english", "confidence", "makesSense", "toneFeedback"],
} as const;

const heardWords = z.object({
  words: z.array(z.object({ pinyin: z.string(), chinese: z.string().default(""), english: z.string().default("") })).max(120),
  english: z.string().default(""),
  confidence: z.number().default(0),
  makesSense: z.boolean().default(false),
});
const heardTones = z.object({
  summary: z.string().trim().max(200).default(""),
  syllables: z.array(z.object({ pinyin: z.string().trim().min(1).max(16), heardTone: z.number().int().min(0).max(5), tip: z.string().trim().max(120).default("") })).max(120),
});

// What Mei heard, or null when there was no clear speech.
export async function checkSaid(audioBase64: string): Promise<CheckedSentence | null> {
  let heard: z.infer<typeof heardWords> | null = null;
  let tones: z.infer<typeof heardTones> = { summary: "", syllables: [] };
  for (let attempt = 1; attempt <= 2 && !heard; attempt++) {
    const response = await getClient().models.generateContent({
      model: GEMINI_LISTEN_MODEL,
      contents: [{ role: "user", parts: [{ inlineData: { data: audioBase64, mimeType: "audio/wav" } }] }],
      config: { systemInstruction: RULES, responseMimeType: "application/json", responseJsonSchema: SCHEMA, maxOutputTokens: CHECK_MAX_OUTPUT_TOKENS, thinkingConfig: FAST_THINKING },
    });
    try {
      const raw: unknown = JSON.parse((response.text ?? "").replace(/^```(?:json)?\s*|\s*```$/g, ""));
      heard = heardWords.parse(raw);
      const parsed = heardTones.safeParse((raw as { toneFeedback?: unknown }).toneFeedback);
      if (parsed.success) tones = parsed.data;
    } catch {
      console.error(`[say it] the check was unreadable (attempt ${attempt})`);
    }
  }
  if (!heard) throw new Error("Gemini answer was not valid JSON after 2 tries.");
  const words = heard.words.flatMap(({ pinyin, chinese, english }): SayWord[] => {
    const py = stripHanzi(pinyin).replace(/\(?\bunclear\b\)?/gi, "…").slice(0, 80);
    if (!py) return [];
    const zh = chinese.replace(/[^\u3400-\u9fff]/g, "").slice(0, 40);
    return [{ py, en: stripHanzi(english).slice(0, 120), ...(zh && py !== "…" ? { zh } : {}) }];
  });
  // Only "unclear" is the same as no speech.
  if (!words.some((word) => /\p{L}/u.test(word.py))) return null;
  const sure = heard.confidence >= LIMITS.hearSure && heard.makesSense && !words.some((word) => word.py.includes("…"));
  const checked = checkTones({ summary: stripHanzi(tones.summary), syllables: tones.syllables.map((item) => ({ ...item, pinyin: stripHanzi(item.pinyin) || "…", tip: stripHanzi(item.tip) })) });
  return { words, english: stripHanzi(heard.english).slice(0, 600), sure, toneFeedback: sure ? checked : MISHEARD };
}
