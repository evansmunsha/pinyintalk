// The start of the note when a person chose "The sound is wrong". The admin page then shows a button to the sounds.
export const SOUND_NOTE = "The sound is wrong.";

// What a person can choose in the popup of the small flag. The first words of the note say which one it was.
export const REPORT_CHOICES = [
  { value: "pinyin", py: "Pīnyīn bú duì", en: "The pinyin is wrong", note: "The pinyin is wrong." },
  { value: "meaning", py: "Yīngwén yìsi bú duì", en: "The English meaning is wrong", note: "The English meaning is wrong." },
  { value: "sound", py: "Shēngyīn bú duì", en: "The sound is wrong", note: SOUND_NOTE },
  { value: "other", py: "Bié de wèntí", en: "Something else", note: "Something else:" },
] as const;
export type ReportChoice = (typeof REPORT_CHOICES)[number]["value"];

export const reportNote = (choice: ReportChoice, note: string): string => `${REPORT_CHOICES.find((item) => item.value === choice)!.note} ${note}`.trim();
