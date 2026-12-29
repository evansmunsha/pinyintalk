"use server";

// Server actions for a person's level and badge, and for closing reports about people.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isMistakeReportAdmin } from "@/lib/admin";
import { levelLockedUntil } from "@/lib/level-lock";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

type ActionResult = { ok: true } | { ok: false; error: string };

// Saves a learner's level. The Native speaker badge is not part of it: only the admin gives that badge.
export async function updateCommunityProfileAction(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = z.object({
    role: z.enum(["beginner", "learner", "advanced"]),
  }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please choose a valid community role." };

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, proficiencyLevelSetAt: true } });
  if (!user) return { ok: false, error: "Your account could not be found." };
  // Ordinary learners can change their level once every 60 days, so levels stay honest.
  const changesLevel = user.role !== "teacher" && user.role !== parsed.data.role;
  const lockedUntil = levelLockedUntil(user.proficiencyLevelSetAt);
  if (changesLevel && lockedUntil) {
    return { ok: false, error: `You can change your level again after ${lockedUntil.toLocaleDateString("en", { day: "numeric", month: "long" })}.` };
  }
  if (!changesLevel) return { ok: true };
  try {
    await prisma.user.update({ where: { id: userId }, data: { role: parsed.data.role, proficiencyLevelSetAt: new Date() }, select: { id: true } });
  } catch (error) {
    console.error("[community-profile] could not update profile:", error);
    return { ok: false, error: "Your community profile could not be saved." };
  }
  // Badges appear on many pages, so refresh them all.
  revalidatePath("/", "layout");
  return { ok: true };
}

// A person gives back their own Native speaker badge. The level badge shows again. A new badge needs a new request.
export async function giveBackNativeBadgeAction(): Promise<ActionResult> {
  const userId = await requireUserId();
  try {
    await prisma.user.update({ where: { id: userId }, data: { nativeSpeaker: false }, select: { id: true } });
  } catch (error) {
    console.error("[community-profile] could not remove badge:", error);
    return { ok: false, error: "This could not be saved. Please try again." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

// Admin: close a user report without taking further action.
// The status column is a plain string ("open" by default), so no schema
// change is needed to mark a report as dismissed.
export async function dismissUserReportAction(reportId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!(await isMistakeReportAdmin(userId))) return { ok: false, error: "This action is not allowed." };
  const parsed = z.string().min(1).max(60).safeParse(reportId);
  if (!parsed.success) return { ok: false, error: "This report could not be found." };
  try {
    const updated = await prisma.userReport.updateMany({
      where: { id: parsed.data, status: "open" },
      data: { status: "dismissed" },
    });
    if (updated.count === 0) return { ok: false, error: "This report could not be found." };
  } catch (error) {
    console.error("[user-reports] could not dismiss report:", error);
    return { ok: false, error: "This report could not be dismissed." };
  }
  revalidatePath("/admin/user-reports");
  revalidatePath("/admin");
  return { ok: true };
}
