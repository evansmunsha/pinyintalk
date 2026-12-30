import { splitPinyinText, toneOf } from "@/lib/pinyin-tones";

// What the model says about the tones: for each syllable the tone it really heard. 0 means it could not hear it well enough.
export type HeardTones = { summary: string; syllables: { pinyin: string; heardTone: number; tip: string }[] };

export type ToneRow = {
  pinyin: string; status: "clear" | "practice" | "unclear"; /** 1 to 4, and 5 is the light tone. 0: not heard. */ heardTone: number; rightTone: number; tip: string;
  /** Only when two sentences are compared: the syllable that was heard. Empty: it was not heard. */
  heard?: string;
};
export type ToneFeedback = {
  summary: string; syllables: ToneRow[]; /** The sentence itself is not sure, so there is no score. */ misheard?: boolean;
  /** What was heard against what the person typed, and not a check of the tones by Mei. */ compared?: boolean;
};

/** Shown when Mei or the phone is not sure about the words. There is never a score then. */
export const MISHEARD: ToneFeedback = { summary: "", syllables: [], misheard: true };

const lettersOf = (syllable: string) => syllable.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase();

// Is this tone good for this syllable? "next" is the syllable behind it.
function toneFits(pinyin: string, heardTone: number, next: string | undefined): boolean {
  const rightTone = toneOf(pinyin);
  const letters = lettersOf(pinyin);
  return heardTone === rightTone
    // A light syllable has no tone to miss.
    || rightTone === 5
    // Two third tones together: the first one is spoken like a second tone.
    || (rightTone === 3 && heardTone === 2 && next !== undefined && toneOf(next) === 3)
    // "yī" and "bù" change before other tones.
    || ((letters === "yi" || letters === "bu") && (heardTone === 2 || heardTone === 4));
}

// The app compares the two tones itself, so a row can never say "clear" and show two different tones.
export function checkTones({ summary, syllables }: HeardTones): ToneFeedback {
  const rows = syllables.map(({ pinyin, heardTone, tip }, index): ToneRow => {
    const status = heardTone === 0 ? "unclear" : toneFits(pinyin, heardTone, syllables[index + 1]?.pinyin) ? "clear" : "practice";
    return { pinyin, status, heardTone, rightTone: toneOf(pinyin), tip: status === "practice" ? tip : "" };
  });
  return { summary, syllables: rows };
}

const syllablesOf = (text: string) => splitPinyinText(text).flatMap(({ text: piece, tone }) => (tone === null ? [] : [piece]));

// "That is not what I said": puts the syllables that were heard beside the ones the person meant.
// One missing or extra syllable does not move the others: the two rows are matched with the fewest changes.
export function compareSaid(heardText: string, meantText: string): ToneFeedback {
  const heard = syllablesOf(heardText);
  const meant = syllablesOf(meantText);
  const same = (i: number, j: number) => lettersOf(heard[i]) === lettersOf(meant[j]);
  // cost[i][j]: the fewest changes from the rest of "heard" (from i) to the rest of "meant" (from j).
  const cost = Array.from({ length: heard.length + 1 }, () => new Array<number>(meant.length + 1).fill(0));
  for (let i = heard.length; i >= 0; i--) {
    for (let j = meant.length; j >= 0; j--) {
      if (i === heard.length || j === meant.length) cost[i][j] = heard.length - i + meant.length - j;
      else cost[i][j] = Math.min(cost[i + 1][j + 1] + (same(i, j) ? 0 : 1), cost[i + 1][j] + 1, cost[i][j + 1] + 1);
    }
  }
  const rows: ToneRow[] = [];
  let i = 0;
  let j = 0;
  while (i < heard.length || j < meant.length) {
    if (i < heard.length && j < meant.length && cost[i][j] === cost[i + 1][j + 1] + (same(i, j) ? 0 : 1)) {
      const heardTone = toneOf(heard[i]);
      const good = same(i, j) && toneFits(meant[j], heardTone, meant[j + 1]);
      rows.push({ pinyin: meant[j], heard: heard[i], status: good ? "clear" : "practice", heardTone, rightTone: toneOf(meant[j]), tip: "" });
      i += 1;
      j += 1;
    } else if (j < meant.length && cost[i][j] === cost[i][j + 1] + 1) {
      rows.push({ pinyin: meant[j], heard: "", status: "practice", heardTone: 0, rightTone: toneOf(meant[j]), tip: "" });
      j += 1;
    } else {
      // An extra syllable that the person did not mean.
      rows.push({ pinyin: "", heard: heard[i], status: "practice", heardTone: toneOf(heard[i]), rightTone: 0, tip: "" });
      i += 1;
    }
  }
  return { summary: "", syllables: rows, compared: true };
}

/** True when two syllables have the same letters, whatever their tones are. */
export const sameLetters = (one: string, two: string) => lettersOf(one) === lettersOf(two);
