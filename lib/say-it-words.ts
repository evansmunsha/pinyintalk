import { pinyin } from "pinyin-pro";
import type { SayWord } from "@/lib/say-it";
import { COMMON_WORDS } from "@/lib/data/common-words";
import { APP_PHRASES } from "@/lib/speech-text";

// Turns what the phone heard into words with pinyin, on the phone itself. It asks no server and costs nothing.
// It is a big file, so only the Say it page loads it.
// A word that is in none of the lists gets its meaning from the server when the sentence is finished (lib/word-meanings.ts).

const bare = (text: string) => text.replace(/[^\p{L}\p{N}]/gu, "");
// First the phrases of the app, then the common words. A long note in brackets is left out: under a word there is little space.
const MEANINGS = new Map([...COMMON_WORDS, ...APP_PHRASES.map((phrase) => [bare(phrase.speech), phrase.meaning.replace(/\s*\([^)]*\)/g, "")] as const)]);

// Where one word ends and the next begins. An old phone cannot say it: then every syllable is one word.
function cut(text: string): string[] {
  if (typeof Intl === "undefined" || !("Segmenter" in Intl)) return text.match(/[a-z0-9']+|\S/giu) ?? [];
  return [...new Intl.Segmenter("zh", { granularity: "word" }).segment(text)].filter((piece) => piece.isWordLike).map((piece) => piece.segment);
}

// The phone often joins small words: "I am not" as one word. In pinyin they are written alone: wǒ bú shì.
function loosen(word: string): string[] {
  if (MEANINGS.has(word)) return [word];
  const pronoun = /^([我你您他她它])(?!们)(.+)$/u.exec(word);
  if (pronoun) return [pronoun[1], ...loosen(pronoun[2])];
  const small = /^([不很])(?![过但同管仅])(.+)$/u.exec(word);
  return small ? [small[1], small[2]] : [word];
}

export function toWords(text: string): SayWord[] {
  // The whole sentence at once, because some signs have two sounds, and "bù" and "yī" change before other tones.
  const sounds = pinyin(text, { type: "all" });
  let place = 0;
  const words: SayWord[] = [];
  for (const word of cut(text).flatMap(loosen)) {
    let py = "";
    let hasSound = false;
    for (const sign of word) {
      const found = sounds.findIndex((item, index) => index >= place && item.origin === sign);
      const sound = found < 0 ? undefined : sounds[found];
      if (found >= 0) place = found + 1;
      if (sound?.isZh) {
        // xī + ān is written xī'ān.
        py += py && /^[aāáǎàoōóǒòeēéěè]/.test(sound.pinyin) ? `'${sound.pinyin}` : sound.pinyin;
        hasSound = true;
      } else if (!/[\u3400-\u9fff]/.test(sign)) py += sign;
    }
    if (py) words.push({ py, en: MEANINGS.get(bare(word)) ?? "", ...(hasSound ? { zh: word } : {}) });
  }
  return words;
}
