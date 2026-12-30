"use server";

import { revalidatePath, updateTag } from "next/cache";
import { adultState, saveAdult } from "@/lib/adult";
import { lockAccount } from "@/lib/age-lock";
import { KIND_WORDS_TAG } from "@/lib/kind-words";
import { requireUserId } from "@/lib/session";

// The answer to "Are you 18 or older?". "Yes" is saved. "No" locks the account (lib/age-lock.ts), and the person goes to /locked.
// Teachers and the admin are never locked: "locked" is then false, and the page only signs the person out.
export async function answerAdultAction(yes: boolean): Promise<{ ok: true; locked?: boolean } | { ok: false; error: string }> {
  const userId = await requireUserId();
  try {
    if (yes === true) {
      await saveAdult(userId);
      revalidatePath("/", "layout");
      return { ok: true };
    }
    // Only a person who was really asked.
    if ((await adultState(userId)) !== "ask") return { ok: true, locked: false };
    const locked = await lockAccount(userId, "said");
    // Their kind words leave the first page.
    if (locked) updateTag(KIND_WORDS_TAG);
    return { ok: true, locked };
  } catch (error) {
    console.error("[adult] could not save the answer:", error instanceof Error ? error.name : "unknown");
    return { ok: false, error: "This could not be saved. Please try again." };
  }
}
