import "server-only";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import type { Label } from "@/lib/ui-text";

// Switches the admin can change in the admin room under Settings. They are saved in the AppSetting table.
// To add a switch, add it to this list. It then shows on the Settings page by itself.
export const SWITCHES = {
  learnersCanReply: {
    label: { py: "Xuéxí zhě kěyǐ huífù", en: "Learners can reply to posts" },
    help: { py: "Guāndiào: zhǐyǒu lǎoshī hé xiě tiězi de rén kěyǐ huífù", en: "Off: only teachers and the writer of the post can reply." },
    defaultOn: true,
  },
  showFounderPhoto: {
    label: { py: "Zài guānyú yè hé shǒuyè xiǎnshì wǒ de zhàopiàn", en: "Show my own profile picture on About and the first page" },
    help: { py: "Guāndiào: xiǎnshì yí gè huà de rén", en: "Off: both pages show a simple drawn person." },
    defaultOn: false,
  },
  videoPreviews: {
    label: { py: "Shèqū lǐ de shìpín yùlǎn", en: "Video previews in Community" },
    help: { py: "Guāndiào: zhǐ xiǎnshì túpiàn", en: "On: the first seconds of a video move without sound. Off: only the picture. It saves data." },
    defaultOn: true,
  },
  phoneVoice: {
    label: { py: "Kěyǐ yòng shǒujī de shēngyīn", en: "Use the phone's own voice when Mei's sound cannot load" },
    help: { py: "Shǒujī de shēngdiào kěnéng bú duì", en: "The phone can say a tone wrongly. Off: a short message and Try again." },
    defaultOn: false,
  },
  phoneAlerts: {
    label: { py: "Shǒujī tíxǐng", en: "Phone alerts for everybody" },
    help: { py: "Guāndiào: méiyǒu rén shōudào shǒujī tíxǐng", en: "Off: nobody gets phone alerts. The bell still works." },
    defaultOn: true,
  },
  // The next two are not on the Settings page. They are on their own page, Plans preview (app/(app)/admin/plans).
  showPlans: {
    label: { py: "Xiǎnshì jìhuà hé fùkuǎn", en: "Show plans and payments" },
    help: { py: "Guāndiào: méiyǒu rén kàndào jìhuà", en: "Off: nobody sees a plan, a price or a payment page." },
    defaultOn: false,
  },
  showPlus: {
    label: { py: "Xiǎnshì Plus", en: "Show Plus" },
    help: { py: "Zhǐyǒu dǎkāi shàngmiàn de cái yǒuyòng", en: "Works only when the switch above is on. The card says “Later”." },
    defaultOn: false,
  },
} as const satisfies Record<string, { label: Label; help: Label; defaultOn: boolean }>;
export const PLAN_SWITCHES = ["showPlans", "showPlus"] as const;

export type SwitchKey = keyof typeof SWITCHES;

// Reads one switch. When it was never changed, or the table is not in the database yet, the default counts.
export async function isSwitchOn(key: SwitchKey): Promise<boolean> {
  const row = await ifReady(() => prisma.appSetting.findUnique({ where: { key }, select: { value: true } }), null);
  return row ? row.value === "on" : SWITCHES[key].defaultOn;
}

// How many teaching videos one teacher can post in a day. The admin can choose 1, 2 or 3. It is 1 at the start.
export async function teachingVideosPerDay(): Promise<number> {
  const row = await ifReady(() => prisma.appSetting.findUnique({ where: { key: "teachingVideosPerDay" }, select: { value: true } }), null);
  const count = Number(row?.value);
  return [1, 2, 3].includes(count) ? count : 1;
}
