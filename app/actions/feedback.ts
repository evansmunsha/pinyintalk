"use server";

// Server action for the "Send feedback" button. The admin reads the messages under Admin room, Feedback.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { LIMITS } from "@/lib/config";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { FEEDBACK_MAX } from "@/lib/feedback";
import { textProblem } from "@/lib/link-permission";
import { ifReady, isMissingTable, NOT_READY } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

const schema = z.object({
  kind: z.enum(["problem", "idea", "kind"]),
  text: z.string().trim().min(3, "Please write a few words.").max(FEEDBACK_MAX, "This text is too long.").refine((text) => !/[\u3400-\u9fff]/.test(text), "Please use pinyin or English, not Chinese characters."),
  mayShow: z.boolean(),
});

// Saves one message. At most 5 a day for each person, counted in the database.
export async function sendFeedbackAction(input: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  const userId = await requireUserId();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const { kind, text, mayShow } = parsed.data;
  try {
    // Before the database push the table is not there. Asked first, so the try does not count.
    const ready = await ifReady(async () => { await prisma.feedback.count({ where: { userId } }); return true; }, false);
    if (!ready) return { ok: false, error: NOT_READY };
    // The same rules as for posts: no contact details, and links only from teachers.
    const problem = await textProblem(userId, [text]);
    if (problem) return { ok: false, error: problem };
    const limit = await rateLimitTake(`feedback:${userId}`, LIMITS.feedbackPerDay, 24 * 60 * 60 * 1000);
    if (!limit.allowed) return { ok: false, error: `You already sent ${LIMITS.feedbackPerDay} messages today. Please come back tomorrow.` };
    // The tick only counts for a kind word.
    await prisma.feedback.create({ data: { userId, kind, text, mayShow: kind === "kind" && mayShow }, select: { id: true } });
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[feedback] could not save:", error);
    return { ok: false, error: "Your message could not be sent. Please try again." };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}
