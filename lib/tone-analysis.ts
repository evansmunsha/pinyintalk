import { toneOf } from "@/lib/pinyin-tones";

// What the model says about the tones: for each syllable the tone it really heard. 0 means it could not hear it well enough.
export type HeardTones = { summary: string; syllables: { pinyin: string; heardTone: number; tip: string }[] };

export type ToneRow = { pinyin: string; status: "clear" | "practice" | "unclear"; /** 1 to 4, and 5 is the light tone. 0: not heard. */ heardTone: number; rightTone: number; tip: string };
export type ToneFeedback = { summary: string; syllables: ToneRow[]; /** The sentence itself is not sure, so there is no score. */ misheard?: boolean };

/** Shown when Mei or the phone is not sure about the words. There is never a score then. */
export const MISHEARD: ToneFeedback = { summary: "", syllables: [], misheard: true };

// The app compares the two tones itself, so a row can never say "clear" and show two different tones.
export function checkTones({ summary, syllables }: HeardTones): ToneFeedback {
  const rows = syllables.map(({ pinyin, heardTone, tip }, index): ToneRow => {
    const rightTone = toneOf(pinyin);
    const letters = pinyin.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase();
    const next = syllables[index + 1];
    const right = heardTone === rightTone
      // A light syllable has no tone to miss.
      || rightTone === 5
      // Two third tones together: the first one is spoken like a second tone.
      || (rightTone === 3 && heardTone === 2 && !!next && toneOf(next.pinyin) === 3)
      // "yī" and "bù" change before other tones.
      || ((letters === "yi" || letters === "bu") && (heardTone === 2 || heardTone === 4));
    const status = heardTone === 0 ? "unclear" : right ? "clear" : "practice";
    return { pinyin, status, heardTone, rightTone, tip: status === "practice" ? tip : "" };
  });
  return { summary, syllables: rows };
}
