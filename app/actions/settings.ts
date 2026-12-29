"use server";

// Server actions for the small switches of the signed in person.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isMistakeReportAdmin } from "@/lib/admin";
import { acceptRequests } from "@/lib/follow";
import { isMissingTable, NOT_READY } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { saveVisibility, VISIBILITIES } from "@/lib/profile-visibility";
import { requireUserId } from "@/lib/session";

// Saves who can see the profile, and the switch for the picture. What they hide is decided in lib/profile-visibility.ts.
export async function savePrivacyAction(input: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  const userId = await requireUserId();
  const parsed = z.object({ visibility: z.enum(VISIBILITIES), hidePicture: z.boolean() }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input" };
  try {
    // Permission check: the profile of a teacher and of the admin is always public.
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
    if (!user || user.role === "teacher" || (await isMistakeReportAdmin(userId))) return { ok: false, error: "A teacher profile is always public." };
    await saveVisibility(userId, parsed.data.visibility, parsed.data.hidePicture);
    // A public profile needs no requests, so everybody who waits becomes a follower.
    if (parsed.data.visibility === "everyone") await acceptRequests(userId);
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[settings] could not save privacy:", error);
    return { ok: false, error: "This could not be saved. Please try again." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

// Turns the English voice after the Chinese voice on or off.
export async function setEnglishAfterAction(value: boolean) {
  const userId = await requireUserId();
  const parsed = z.boolean().safeParse(value);
  if (!parsed.success) return { ok: false as const, error: "Invalid input" };
  await prisma.user.update({ where: { id: userId }, data: { englishAfterChinese: parsed.data }, select: { id: true } });
  revalidatePath("/", "layout");
  return { ok: true as const };
}
