import { pinyin } from "pinyin-pro";
import type { SayWord } from "@/lib/say-it";
import { COMMON_WORDS } from "@/lib/data/common-words";
import { KNOWN_WORDS } from "@/lib/known-words";
import { APP_PHRASES } from "@/lib/speech-text";

// Turns what the phone heard into words with pinyin, on the phone itself. It asks no server and costs nothing.
// It is a big file, so only the Say it page loads it. The server uses it too, to check the answer of the AI (lib/say-it-sentence.ts).
// After Done the server cuts the whole sentence again with more care. These words are what the person sees while speaking,
// and what stays when the server cannot answer.

const SIGNS = "\\u3400-\\u9fff";
const bare = (text: string) => text.replace(/[^\p{L}\p{N}]/gu, "");
const isSign = (letter: string) => /[\u3400-\u9fff]/.test(letter);
// First the phrases of the app, then the common words. A long note in brackets is left out: under a word there is little space.
const MEANINGS = new Map([...COMMON_WORDS, ...APP_PHRASES.map((phrase) => [bare(phrase.speech), phrase.meaning.replace(/\s*\([^)]*\)/g, "")] as const)]);

const NAMES = KNOWN_WORDS.flatMap((word) => (word.zh && word.sound ? [{ ...word, zh: word.zh, sound: word.sound }] : []));
const LATIN_NAMES = KNOWN_WORDS.filter((word) => !word.zh);
const latinName = (text: string) => LATIN_NAMES.find((word) => word.py.toLowerCase() === text.toLowerCase());
/** The short meaning from the lists of the app. */
export const listedMeaning = (word: string) => MEANINGS.get(word);
/** The word when it is one of the names that are always kept whole. */
export const knownWord = (text: string) => NAMES.find((word) => word.zh === text) ?? latinName(text);

// ---------- The sound of the whole sentence ----------

// Signs with two sounds that the list of pinyin-pro often gets wrong in a normal sentence. "before" and "after" are the signs beside it.
const TWO_SOUNDS: Record<string, (before: string, after: string) => string | null> = {
  // "only", and not the word that counts animals: one cat, two cats.
  只: (before) => (/[一二两三四五六七八九十几这那每半百]$/.test(before) ? null : "zhǐ"),
  // "to teach", and not the "jiào" in teacher, classroom, education or religion.
  教: (before, after) => (/^[授室育师练材堂科训养导徒员程案具条主]/.test(after) || /[宗佛请指说管家助赐受基]$/.test(before) ? "jiào" : "jiāo"),
};
/** The app decides these signs itself, also when the AI says something else. */
export const decidedHere = (sign: string) => sign in TWO_SOUNDS;
// Here "zi" at the end of a word keeps its third tone.
const FULL_ZI = /[电女男王孔原分种瓜父母弟君才亲量孟庄老因精质中太公孝莲天独]$/;
// Words whose last part is light. The list of pinyin-pro gives it a full tone.
const LIGHT_END: Record<string, string> = { 没关系: "xi" };

type Sound = { sign: string; sound: string | null };

// One entry for each sign, with the sound it has in this sentence.
function soundsOf(text: string): Sound[] {
  return pinyin(text, { type: "all" }).map((item, index, all) => {
    if (!item.isZh) return { sign: item.origin, sound: null };
    const before = all.slice(Math.max(0, index - 2), index).map((other) => other.origin).join("");
    const after = all.slice(index + 1, index + 3).map((other) => other.origin).join("");
    return { sign: item.origin, sound: TWO_SOUNDS[item.origin]?.(before, after) ?? item.pinyin };
  });
}

/** Every sound that this sign can have, for example ["jiāo", "jiào"]. */
export const soundsOfSign = (sign: string): string[] => pinyin(sign, { type: "array", multiple: true });

// A name was heard, but the phone wrote it with other signs: when the sound is the same, it gets the spelling the app knows.
// Our own letters too: "pinyin talk" becomes "Pinyin Talk". Nothing else in the sentence changes.
export function fixNames(text: string): string {
  const inSigns = text.replace(new RegExp(`[${SIGNS}]+`, "g"), (run) => {
    const signs = [...run];
    const sounds = pinyin(run, { type: "array" });
    if (sounds.length !== signs.length) return run;
    for (const name of NAMES) {
      const wanted = name.sound.split(" ");
      for (let at = 0; at + wanted.length <= signs.length; at++) {
        if (wanted.every((sound, index) => sounds[at + index] === sound)) signs.splice(at, wanted.length, ...name.zh);
      }
    }
    return signs.join("");
  });
  // The phone often hears the name Mei as the English word "may". Between Chinese words it is always the name.
  const withMei = inSigns
    .replace(new RegExp(`([${SIGNS}][\\s,，]*)may(?=[\\s,，]*(?:[${SIGNS}]|$))`, "giu"), "$1Mei")
    .replace(new RegExp(`^(\\s*)may(?=[\\s,，]*[${SIGNS}])`, "iu"), "$1Mei");
  return LATIN_NAMES.reduce((all, name) => all.replace(new RegExp(`(?<![\\p{L}])${name.py.replace(" ", "\\s*")}(?![a-z])`, "giu"), name.py), withMei);
}

// ---------- Where one word ends and the next begins ----------

const isWord = (text: string) => COMMON_WORDS.has(text) || NAMES.some((name) => name.zh === text) || /^[一两几][点会]儿?$|^一点点$|^[一二两三四五六七八九十几这那哪每][个只本张次天年件位]$/.test(text);

/** The sound of every Chinese sign in the sentence, in order. */
export const signSounds = (text: string): string[] => soundsOf(text).flatMap(({ sound }) => (sound ? [sound] : []));

function pieces(text: string): string[] {
  if (typeof Intl === "undefined" || !("Segmenter" in Intl)) return [];
  return [...new Intl.Segmenter("zh", { granularity: "word" }).segment(text)].map((piece) => piece.segment);
}

// Cuts one run of Chinese signs. It looks at the whole run and takes the way with the fewest and best known words.
// The cutting of the browser is only a hint: it often joins small words ("only want") and cuts names.
function cutSigns(run: string): string[] {
  const signs = [...run];
  const hints = new Set<string>();
  let place = 0;
  for (const piece of pieces(run)) {
    hints.add(`${place}:${piece}`);
    place += [...piece].length;
  }
  // best[i]: the lowest price from sign i to the end, and the length of the word that starts there.
  const best: { price: number; length: number }[] = Array.from({ length: signs.length + 1 }, () => ({ price: 0, length: 0 }));
  for (let at = signs.length - 1; at >= 0; at--) {
    best[at] = { price: Infinity, length: 1 };
    for (let length = 1; length <= Math.min(8, signs.length - at); length++) {
      const word = signs.slice(at, at + length).join("");
      const hint = hints.has(`${at}:${word}`);
      // A word from the list is cheapest. A word that only the browser knows costs a little more than the same signs as words from the list.
      const price = isWord(word) ? (hint ? 0.9 : 1) : length === 1 ? 2 : hint ? length + 0.1 : Infinity;
      const all = price + best[at + length].price;
      if (all < best[at].price) best[at] = { price: all, length };
    }
  }
  const words: string[] = [];
  for (let at = 0; at < signs.length; at += best[at].length) words.push(signs.slice(at, at + best[at].length).join(""));
  // The small "r" at the end belongs to the word before it. It is never a word of its own.
  return words.reduce<string[]>((all, word) => {
    if (word === "儿" && all.length) all[all.length - 1] += word;
    else all.push(word);
    return all;
  }, []);
}

const LATIN_WORD = new RegExp(`${LATIN_NAMES.map((name) => name.py).join("|")}|[\\p{L}\\p{N}'’-]+`, "giu");

function cut(text: string): string[] {
  return text.split(new RegExp(`([${SIGNS}]+)`)).flatMap((part, index) => (index % 2 ? cutSigns(part) : part.match(LATIN_WORD) ?? []));
}

/** Writes the syllables of one word together: xī + ān is xī'ān, and a last "r" is only the letter r. */
export function joinSyllables(syllables: string[]): string {
  return syllables.reduce((all, sound) => (all && /^[aāáǎàoōóǒòeēéěè]/i.test(sound) ? `${all}'${sound}` : all + sound), "");
}

// The sounds inside one word, with the small changes that only a word has.
export function wordSounds(word: string, sounds: string[]): string[] {
  const signs = [...word];
  return signs.map((sign, index) => {
    const last = index > 0 && index === signs.length - 1;
    if (last && sign === "儿" && !/[女婴幼胎孤男健小]$/.test(signs[index - 1])) return "r";
    if (last && sign === "子" && sounds[index] === "zǐ" && !FULL_ZI.test(signs[index - 1])) return "zi";
    if (last && sign === "个" && /[这那哪]/.test(signs[index - 1])) return "ge";
    if (last && LIGHT_END[word]) return LIGHT_END[word];
    return sounds[index];
  });
}

export function toWords(heard: string): SayWord[] {
  const text = fixNames(heard);
  // The whole sentence at once, because some signs have two sounds, and "bù" and "yī" change before other tones.
  const sounds = soundsOf(text);
  let place = 0;
  return cut(text).flatMap((word): SayWord[] => {
    const known = knownWord(word);
    if (!isSign(word[0])) return [known ? { py: known.py, en: known.en } : { py: word, en: "" }];
    const mine = [...word].map((sign) => {
      const found = sounds.findIndex((item, index) => index >= place && item.sign === sign);
      if (found >= 0) place = found + 1;
      return sounds[found]?.sound ?? "";
    });
    if (known) return [{ py: known.py, en: known.en, zh: word }];
    const py = joinSyllables(wordSounds(word, mine));
    return py ? [{ py, en: MEANINGS.get(word) ?? MEANINGS.get(word.replace(/儿$/, "")) ?? (word === "一点点" ? "a little bit" : ""), zh: word }] : [];
  });
}
