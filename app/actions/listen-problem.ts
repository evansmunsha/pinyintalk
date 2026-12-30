"use server";

import { z } from "zod";
import { logAdmin } from "@/lib/admin-log";
import { zambiaTime } from "@/lib/app-day";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { requireUserId } from "@/lib/session";

const schema = z.object({
  kind: z.enum(["network", "blocked", "other"]),
  browser: z.enum(["Chrome", "Safari", "Samsung Internet", "Edge", "Opera", "Firefox", "Another browser"]),
});

// One line in the Activity log when the listening of a phone failed in "Say it", at most once a day for each person.
// It has no name, no sound and no words: only what went wrong, the browser and the time.
export async function logListenProblemAction(input: unknown): Promise<void> {
  const userId = await requireUserId();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return;
  try {
    if (!(await rateLimitTake(`listen-problem:${userId}`, 1, 86_400_000)).allowed) return;
    await logAdmin("Say it: listening failed", `${parsed.data.kind}, ${parsed.data.browser}, ${zambiaTime(new Date())}`);
  } catch (error) {
    console.error("[say it] could not count a listening problem:", error instanceof Error ? error.name : "unknown");
  }
}
