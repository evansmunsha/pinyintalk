"use server";

import { revalidatePath } from "next/cache";
import { logAdmin } from "@/lib/admin-log";
import { adultState, saveAdult } from "@/lib/adult";
import { fullDateLabel } from "@/lib/dates";
import { UNDER_AGE_DAYS } from "@/lib/config";
import { rateLimitTake } from "@/lib/db-rate-limit";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

const DAY = 86_400_000;

// The answer to "Are you 18 or older?". "Yes" is saved. "No" changes nothing on the account:
// the admin gets one line in the Activity log, and the page then signs the person out.
export async function answerAdultAction(yes: boolean): Promise<{ ok: true } | { ok: false; error: string }> {
  const userId = await requireUserId();
  try {
    if (yes === true) {
      await saveAdult(userId);
      revalidatePath("/", "layout");
      return { ok: true };
    }
    // Only a person who was really asked, and one line for each person, also when they answer again.
    if ((await adultState(userId)) === "ask" && (await rateLimitTake(`not-adult:${userId}`, 1, UNDER_AGE_DAYS * DAY)).allowed) {
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
      if (user) await logAdmin("Said: not 18 yet", `${user.name}. Keep the account until ${fullDateLabel(new Date(Date.now() + UNDER_AGE_DAYS * DAY)).en}. Then you may suspend it under People.`);
    }
    return { ok: true };
  } catch (error) {
    console.error("[adult] could not save the answer:", error instanceof Error ? error.name : "unknown");
    return { ok: false, error: "This could not be saved. Please try again." };
  }
}
