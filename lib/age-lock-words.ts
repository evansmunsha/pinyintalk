import type { Label } from "@/lib/ui-text";

// The words of the age lock, for the locked page and the Admin room. No server code here.
export const APPEAL_LETTERS = 300;

type Reason = "said" | "text:name" | "text:bio";

export const WHY_LOCKED: Record<Reason, Label> = {
  said: { py: "Nǐ gàosu wǒmen, nǐ hái méi mǎn shíbā suì", en: "You told us you are under 18." },
  "text:name": { py: "Zài nǐ de míngzi lǐ, wǒmen kàndào nǐ kěnéng bù mǎn shíbā suì", en: "We found a sign that you are under 18 in what you wrote in your profile (name)." },
  "text:bio": { py: "Zài nǐ de gèrén jièshào lǐ, wǒmen kàndào nǐ kěnéng bù mǎn shíbā suì", en: "We found a sign that you are under 18 in what you wrote in your profile (About me)." },
};

export const WHY_FOR_ADMIN: Record<Reason, Label> = {
  said: { py: "Zìjǐ shuō de", en: "The person said so." },
  "text:name": { py: "Zài míngzi lǐ", en: "A clear sign in the name." },
  "text:bio": { py: "Zài gèrén jièshào lǐ", en: "A clear sign in About me." },
};
