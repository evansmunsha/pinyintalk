import type { Label } from "@/lib/ui-text";

// The three kinds of feedback. The form, the server and the admin page all use this list.
export const FEEDBACK_KINDS = {
  problem: { py: "Wèntí", en: "Problem" },
  idea: { py: "Xiǎngfǎ", en: "Idea" },
  kind: { py: "Gǔlì de huà", en: "Kind word" },
} as const satisfies Record<string, Label>;

export type FeedbackKind = keyof typeof FEEDBACK_KINDS;
export const FEEDBACK_MAX = 1000;
// The longest name a person can choose to show under their kind words.
export const SHOW_NAME_MAX = 30;
