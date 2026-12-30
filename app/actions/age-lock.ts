"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { adminUserId, isMistakeReportAdmin } from "@/lib/admin";
import { clearLock, keepLock, lockOf, saveAppeal } from "@/lib/age-lock";
import { APPEAL_LETTERS } from "@/lib/age-lock-words";
import { rateLimitAllows, rateLimitHit, rateLimitTake } from "@/lib/db-rate-limit";
import { KIND_WORDS_TAG } from "@/lib/kind-words";
import { isMissingTable, NOT_READY } from "@/lib/new-tables";
import { alertPhones } from "@/lib/phone-alerts";
import { requireLockedUserId, requireUserId } from "@/lib/session";

type Result = { ok: true } | { ok: false; error: string };
const DAY = 86_400_000;
const box = z.string().trim().max(APPEAL_LETTERS, `Please write at most ${APPEAL_LETTERS} letters.`);

// "This is a mistake": a locked person writes to the admin. One at a time, and one a day.
export async function sendAgeAppealAction(input: unknown): Promise<Result> {
  const userId = await requireLockedUserId();
  const parsed = z.object({ about: box, text: box.min(3, "Please write a few words about yourself.") }).safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const { about, text } = parsed.data;
  try {
    const lock = await lockOf(userId);
    if (lock && lock.reason !== "said" && about.length < 3) return { ok: false, error: "Please write where you wrote this, and what you meant." };
    const dayKey = `age-appeal:${userId}`;
    if (!(await rateLimitAllows(dayKey, 1))) return { ok: false, error: "You can send this once a day. Please try again tomorrow." };
    if (!(await saveAppeal(userId, about || null, text))) return { ok: false, error: "We received it already. We will look at it." };
    await rateLimitHit(dayKey, DAY);
    await tellAdmin();
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[age lock] could not save the appeal:", error instanceof Error ? error.name : "unknown");
    return { ok: false, error: "This could not be sent. Please try again." };
  }
  revalidatePath("/locked");
  return { ok: true };
}

// One phone alert for the admin, at most one a day. The number in the Admin room always counts all of them.
async function tellAdmin(): Promise<void> {
  const adminId = await adminUserId();
  if (!adminId || !(await rateLimitTake("age-appeal-alert", 1, DAY)).allowed) return;
  alertPhones([adminId], { type: "admin_message", message: "Someone asks about an age lock.", link: "/admin/age-locks" });
}

// The answer of the admin. "clear" opens the account again, "keep" leaves it locked.
export async function answerAgeLockAction(input: unknown): Promise<Result> {
  const adminId = await requireUserId();
  if (!(await isMistakeReportAdmin(adminId))) return { ok: false, error: "You are not allowed to do that." };
  const parsed = z.object({ userId: z.string().min(1).max(60), clear: z.boolean() }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "This person could not be found." };
  try {
    const done = parsed.data.clear ? await clearLock(parsed.data.userId) : await keepLock(parsed.data.userId);
    if (!done) return { ok: false, error: "This was answered already. Please reload the page." };
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[age lock] could not save the answer:", error instanceof Error ? error.name : "unknown");
    return { ok: false, error: "This could not be saved. Please try again." };
  }
  updateTag(KIND_WORDS_TAG);
  revalidatePath("/", "layout");
  return { ok: true };
}
