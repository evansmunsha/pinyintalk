// Cards that show once and never come back after the person closes them. No server code here.
export const CARD_NAMES = ["teacher-welcome", "phone-alerts", "community-new", "community-tones", "email-check", "plans-reminder"] as const;
/** A message of the admin at the top of the app has its own name, "announcement:<id>". */
export type CardName = (typeof CARD_NAMES)[number] | `announcement:${string}`;

export const isCardName = (name: unknown): name is CardName =>
  typeof name === "string" && ((CARD_NAMES as readonly string[]).includes(name) || /^announcement:[A-Za-z0-9_-]{1,60}$/.test(name));
