import "server-only";
import { unstable_cache } from "next/cache";
import { adminUserId } from "@/lib/admin";
import { isSwitchOn } from "@/lib/app-settings";
import prisma from "@/lib/prisma";

// The picture of the person who made Pinyin Talk, on the About page and in "Our story" on the first page.
// The admin switches it on in the admin room under Settings. It is then the admin's own profile picture.
// Switched off, the pages show a simple drawn person.

export const FOUNDER_PHOTO_TAG = "founder-photo";

// Remembered until the admin changes the switch or their profile picture.
const readFounderPhoto = unstable_cache(
  async (): Promise<string | null> => {
    if (!(await isSwitchOn("showFounderPhoto"))) return null;
    const adminId = await adminUserId();
    if (!adminId) return null;
    const admin = await prisma.user.findUnique({ where: { id: adminId }, select: { profileImageUrl: true } });
    return admin?.profileImageUrl ?? null;
  },
  ["founder-photo"],
  { tags: [FOUNDER_PHOTO_TAG] },
);

// If the database cannot answer, the pages show the drawn person.
export async function getFounderPhoto(): Promise<string | null> {
  try {
    return await readFounderPhoto();
  } catch {
    return null;
  }
}
