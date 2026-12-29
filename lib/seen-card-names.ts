// Cards that show once and never come back after the person closes them. No server code here.
export const CARD_NAMES = ["teacher-welcome", "phone-alerts"] as const;
export type CardName = (typeof CARD_NAMES)[number];
