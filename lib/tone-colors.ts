export const TONE_COLORS = {
  first: "#2563eb",
  second: "#16a34a",
  third: "#9333ea",
  fourth: "#dc2626",
  neutral: "#6b7280",
} as const;

export const TONE_COLORS_LIGHT = {
  first: "#1d4ed8",
  second: "#166534",
  third: "#7e22ce",
  fourth: "#b91c1c",
  neutral: "#4b5563",
} as const;

export const TONE_COLORS_DARK = {
  first: "#60a5fa",
  second: "#4ade80",
  third: "#c084fc",
  fourth: "#f87171",
  neutral: "#9ca3af",
} as const;

export const TONE_EXAMPLES = [
  { tone: 1, name: "First tone", namePinyin: "Dì yī shēng", pinyin: "mā" },
  { tone: 2, name: "Second tone", namePinyin: "Dì èr shēng", pinyin: "má" },
  { tone: 3, name: "Third tone", namePinyin: "Dì sān shēng", pinyin: "mǎ" },
  { tone: 4, name: "Fourth tone", namePinyin: "Dì sì shēng", pinyin: "mà" },
  { tone: 5, name: "Neutral tone", namePinyin: "Qīngshēng", pinyin: "ma" },
] as const;
