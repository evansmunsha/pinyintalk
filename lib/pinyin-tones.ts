const TONE_OF: Record<string, 1 | 2 | 3 | 4> = {};
const MARKS: [string, string][] = [
  ["aeiouü", "āēīōūǖ"],
  ["aeiouü", "áéíóúǘ"],
  ["aeiouü", "ǎěǐǒǔǚ"],
  ["aeiouü", "àèìòùǜ"],
];
MARKS.forEach(([, chars], i) => {
  for (const ch of chars) {
    TONE_OF[ch] = (i + 1) as 1 | 2 | 3 | 4;
    TONE_OF[ch.toUpperCase()] = (i + 1) as 1 | 2 | 3 | 4;
  }
});

const VOWELS = "aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ";
const SYLLABLE = new RegExp(
  `((?:zh|ch|sh|[bpmfdtnlgkhjqxrzcswy])?[${VOWELS}]+(?:ng(?![${VOWELS}])|n(?![${VOWELS}])|r(?![${VOWELS}]))?)`,
  "gi"
);

export function toneOf(syllable: string): number {
  for (const ch of syllable) if (TONE_OF[ch]) return TONE_OF[ch];
  return 5;
}

// How many syllables a word has when it is read aloud. A word without any tone mark, like the name of the app, counts as one.
export function syllableCount(word: string): number {
  if (![...word].some((letter) => TONE_OF[letter])) return 1;
  return Math.max(1, splitPinyinText(word).filter((piece) => piece.tone !== null).length);
}

export function splitPinyinText(value: string) {
  return value.split(SYLLABLE).map((text, index) => ({
    text,
    tone: index % 2 === 1 ? toneOf(text) : null,
  }));
}
