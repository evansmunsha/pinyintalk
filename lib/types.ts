export type PhraseDTO = {
  id: string;
  pinyin: string;
  meaning: string;
  note: string | null;
  speechText: string | null;
};

export type MeiReply = {
  pinyin: string;
  speech?: string;
  english: string;
  note: string;
  newPhrase?: { pinyin: string; meaning: string; speech?: string } | null;
};

// One line of a story. "speech" is hidden text for the voice and must never be shown.
export type StoryLine = { pinyin: string; english: string; speech: string };
