import "server-only";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";

// Switches the admin can change in the admin room under Settings. They are saved in the AppSetting table.
// To add a switch, add it to this list. It then shows on the Settings page by itself.
export const SWITCHES = {
  learnersCanReply: {
    label: { py: "Xuéxí zhě kěyǐ huífù", en: "Learners can reply to posts" },
    help: "On: everybody can reply to any post. Off: only teachers and the person who wrote the post can reply.",
    defaultOn: true,
  },
  showFounderPhoto: {
    label: { py: "Zài guānyú yè hé shǒuyè xiǎnshì wǒ de zhàopiàn", en: "Show my own profile picture on About and the first page" },
    help: "On: both pages show the profile picture of your admin account. Off: they show a simple drawn person.",
    defaultOn: false,
  },
} as const;

export type SwitchKey = keyof typeof SWITCHES;

// Reads one switch. When it was never changed, or the table is not in the database yet, the default counts.
export async function isSwitchOn(key: SwitchKey): Promise<boolean> {
  const row = await ifReady(() => prisma.appSetting.findUnique({ where: { key }, select: { value: true } }), null);
  return row ? row.value === "on" : SWITCHES[key].defaultOn;
}
