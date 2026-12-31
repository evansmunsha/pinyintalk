// Names and places that "Say it" always keeps in one piece. To add one, add a line here.
// The Chinese text is hidden: it is only the key to find the word. Never render it.
// NEEDS A NATIVE SPEAKER TO CHECK.

export type KnownWord = { /** The spelling the app uses. */ zh?: string; /** The sound, one syllable for each sign. A name with the same sound gets the spelling above. */ sound?: string; /** What the app shows. */ py: string; en: string };

export const KNOWN_WORDS: KnownWord[] = [
  { zh: "赞比亚", sound: "zàn bǐ yà", py: "Zànbǐyà", en: "Zambia" },
  { zh: "埃文斯", sound: "āi wén sī", py: "Āiwénsī", en: "Evans (a name)" },
  // Names in our own letters. They have no Chinese signs.
  { py: "Pinyin Talk", en: "this app (a name)" },
  { py: "Mei", en: "the AI teacher (a name)" },
  { py: "Evans", en: "a name" },
];
