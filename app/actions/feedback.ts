"use server";

// Server action for the "Send feedback" button. The admin reads the messages under Admin room, Feedback.
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { LIMITS } from "@/lib/config";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { FEEDBACK_MAX, SHOW_NAME_MAX } from "@/lib/feedback";
import { KIND_WORDS_TAG } from "@/lib/kind-words";
import { LINK_ERROR, linksBlocked, textProblem } from "@/lib/link-permission";
import { ifReady, isMissingTable, NOT_READY } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

const schema = z.object({
  kind: z.enum(["problem", "idea", "kind"]),
  text: z.string().trim().min(3, "Please write a few words.").max(FEEDBACK_MAX, "This text is too long.").refine((text) => !/[\u3400-\u9fff]/.test(text), "Please use pinyin or English, not Chinese characters."),
  mayShow: z.boolean(),
  showName: z.string().trim().max(SHOW_NAME_MAX, `The name can have up to ${SHOW_NAME_MAX} letters.`).refine((text) => !/[\u3400-\u9fff]/.test(text), "Please use pinyin or English, not Chinese characters."),
});

// Saves one message. At most 5 a day for each person, counted in the database.
export async function sendFeedbackAction(input: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  const userId = await requireUserId();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const { kind, text } = parsed.data;
  // The tick and the name only count for a kind word.
  const mayShow = kind === "kind" && parsed.data.mayShow;
  const showName = mayShow ? parsed.data.showName : "";
  try {
    // Before the database push the table is not there. Asked first, so the try does not count.
    const ready = await ifReady(async () => { await prisma.feedback.count({ where: { userId } }); return true; }, false);
    if (!ready) return { ok: false, error: NOT_READY };
    // Only the admin reads feedback, so contact details are allowed there. Links are only from teachers.
    // Words that may go on the first page follow the same rules as posts.
    const problem = mayShow ? await textProblem(userId, [text, showName]) : (await linksBlocked(userId, [text])) ? LINK_ERROR : null;
    if (problem) return { ok: false, error: problem };
    const limit = await rateLimitTake(`feedback:${userId}`, LIMITS.feedbackPerDay, 24 * 60 * 60 * 1000);
    if (!limit.allowed) return { ok: false, error: `You already sent ${LIMITS.feedbackPerDay} messages today. Please come back tomorrow.` };
    const saved = await prisma.feedback.create({ data: { userId, kind, text, mayShow }, select: { id: true } });
    // The name is saved apart. Before the database push there is no place for it, and the message still arrives.
    if (showName) await ifReady(() => prisma.feedback.update({ where: { id: saved.id }, data: { showName }, select: { id: true } }), null);
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[feedback] could not save:", error);
    return { ok: false, error: "Your message could not be sent. Please try again." };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}

// The person takes their own kind word off the first page, or deletes it for good.
export async function changeMyKindWordAction(input: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  const userId = await requireUserId();
  const parsed = z.object({ id: z.string().min(1).max(60), action: z.enum(["take-off", "delete"]) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "This did not work. Please try again." };
  // Permission check: the search has the person's own id in it, so nobody can change the words of somebody else.
  const mine = { id: parsed.data.id, userId, kind: "kind" };
  try {
    // Without the tick the words can never be shown again, also not by the admin.
    if (parsed.data.action === "delete") await prisma.feedback.deleteMany({ where: mine });
    else await prisma.feedback.updateMany({ where: mine, data: { mayShow: false, status: "read" } });
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[feedback] could not change:", error);
    return { ok: false, error: "This could not be saved. Please try again." };
  }
  updateTag(KIND_WORDS_TAG);
  revalidatePath("/", "layout");
  return { ok: true };
}
