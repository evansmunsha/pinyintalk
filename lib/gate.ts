import type { Label } from "@/lib/ui-text";

// The two reasons why a person can read and practise, but not write to other people yet. The server says no in
// lib/community-gate.ts and sends the English words below. When a page would show these words as an error, the shared
// popup opens instead (components/CommunityGate.tsx). So every place works the same way.

export const GATE = {
  email: { py: "Qǐng xiān quèrèn nǐ de yóuxiāng. Wǒmen gěi nǐ fā le yóujiàn", en: "Please confirm your email first. We sent you a message." },
  adult: { py: "Qǐng xiān gàosu wǒmen, nǐ mǎn shíbā suì le ma?", en: "Please tell us first that you are 18 or older." },
} as const satisfies Record<string, Label>;
export type GateKind = keyof typeof GATE;

export const GATE_EVENT = "pinyin-talk-gate";

export const gateKind = (message: string): GateKind | null =>
  message === GATE.email.en ? "email" : message === GATE.adult.en ? "adult" : null;

// Opens the popup when the message is one of the two reasons. False means: it is a normal error.
export function openGate(message: string): boolean {
  const kind = gateKind(message);
  if (!kind) return false;
  window.dispatchEvent(new CustomEvent<GateKind>(GATE_EVENT, { detail: kind }));
  return true;
}
