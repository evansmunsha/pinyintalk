export const TONE_COLORS = {
  first: "#2563eb",
  second: "#16a34a",
  third: "#9333ea",
  fourth: "#dc2626",
  neutral: "#6b7280",
} as const;

export const TONE_EXAMPLES = [
  { tone: 1, name: "First tone", namePinyin: "Dì yī shēng", pinyin: "mā" },
  { tone: 2, name: "Second tone", namePinyin: "Dì èr shēng", pinyin: "má" },
  { tone: 3, name: "Third tone", namePinyin: "Dì sān shēng", pinyin: "mǎ" },
  { tone: 4, name: "Fourth tone", namePinyin: "Dì sì shēng", pinyin: "mà" },
  { tone: 5, name: "Neutral tone", namePinyin: "Qīngshēng", pinyin: "ma" },
] as const;
