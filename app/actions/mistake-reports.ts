"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isMistakeReportAdmin } from "@/lib/admin";
import { auth } from "@/lib/auth";
import { hasBlockBetweenUsers } from "@/lib/community-access";
import { textProblem } from "@/lib/link-permission";
import { notify } from "@/lib/notify";
import { postPage } from "@/lib/post-notices";
import { communityProblem } from "@/lib/community-gate";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { BLOCKED_NOTICE, errorLabel } from "@/lib/ui-text";

const reportSchema = z.object({
  exactText: z.string().trim().min(1).max(1000),
  page: z.string().trim().min(1).max(300).refine((value) => value.startsWith("/") && !value.startsWith("//")),
  note: z.string().trim().min(3).max(500),
  targetType: z.enum(["app_label", "post_owner"]).default("app_label"),
  targetId: z.string().trim().min(1).max(1000).optional(),
});

export type MistakeReportResult =
  | { ok: true }
  | { ok: false; error: { py: string; en: string } };

const todayStart = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};

// Saves a report about wrong words. It goes to the admin, or to the person who wrote the post.
export async function submitMistakeReport(input: unknown): Promise<MistakeReportResult> {
  // The flag is also on pages for visitors, like the first page and sign in. Their words stay in the popup.
  const session = await auth();
  if (session?.lockedId) return { ok: false, error: { py: "Nǐ de zhànghào suǒ shàng le", en: "Your account is locked, so this report cannot be sent." } };
  const userId = session?.user?.id;
  if (!userId) return { ok: false, error: { py: "Qǐng xiān dēnglù", en: "Please sign in first. Then you can send a report." } };
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: { py: "Qǐng jiǎnchá nǐ de bàogào.", en: "Please check your report and try again." } };
  }

  let targetOwnerId: string | null = null;
  // The post the words are in. For a reply, this is the post it answers.
  let postId = "";
  if (parsed.data.targetType === "post_owner") {
    // A correction goes to another person, so it needs the same check as a reply. A report about the words of the app goes to the admin and always works.
    const gate = await communityProblem(userId);
    if (gate) return { ok: false, error: errorLabel(gate) };
    if (!parsed.data.targetId) {
      return { ok: false, error: { py: "Wúxiào de tiězi.", en: "This post could not be found." } };
    }

    const [question, response] = await Promise.all([
      prisma.communityQuestion.findUnique({
        where: { id: parsed.data.targetId },
        select: { id: true, userId: true, text: true, meaning: true },
      }),
      prisma.teacherResponse.findUnique({
        where: { id: parsed.data.targetId },
        select: { id: true, teacherId: true, text: true, examplePinyin: true, questionId: true },
      }),
    ]);
    const post = question
      ? { ownerId: question.userId, texts: [question.text, question.meaning] }
      : response?.teacherId
        ? { ownerId: response.teacherId, texts: [response.examplePinyin ?? response.text, response.text] }
        : null;
    const reportedLines = parsed.data.exactText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (
      !post ||
      reportedLines.length === 0 ||
      !reportedLines.every((line) =>
        post.texts.some((value) => value?.includes(line))
      )
    ) {
      return { ok: false, error: { py: "Wénzì yǐjīng gēnggǎi huò wúxiào.", en: "That text is no longer available to report." } };
    }
    targetOwnerId = post.ownerId;
    postId = question?.id ?? response?.questionId ?? "";
    // Permission check: a block in either direction stops corrections to the owner. Reports to the admin always work.
    if (post.ownerId !== userId && (await hasBlockBetweenUsers(userId, post.ownerId))) return { ok: false, error: BLOCKED_NOTICE };
    // The owner of the post reads this note, so the rules for links and contact details count here too.
    const problem = await textProblem(userId, [parsed.data.note]);
    if (problem) return { ok: false, error: errorLabel(problem) };
  }

  try {
    const created = await prisma.$transaction(async (tx) => {
      const count = await tx.mistakeReport.count({
        where: { userId, createdAt: { gte: todayStart() } },
      });
      if (count >= 10) return "limit" as const;
      // The same words only once a day for each person.
      const again = await tx.mistakeReport.findFirst({ where: { userId, createdAt: { gte: todayStart() }, exactText: parsed.data.exactText }, select: { id: true } });
      if (again) return "again" as const;

      await tx.mistakeReport.create({
        data: {
          userId,
          exactText: parsed.data.exactText,
          page: parsed.data.page,
          note: parsed.data.note,
          targetType: parsed.data.targetType,
          targetId: parsed.data.targetId ?? parsed.data.exactText,
          targetOwnerId,
        },
      });
      return "saved" as const;
    }, { isolationLevel: "Serializable" });

    if (created === "again") {
      return { ok: false, error: { py: "Nǐ jīntiān yǐjīng bàogào guo zhè jù huà", en: "You reported these words today already. Thank you! We will look at them." } };
    }
    if (created === "limit") {
      return { ok: false, error: { py: "Nǐ jīntiān yǐjīng fā le shí tiáo bàogào.", en: "You’ve reached today’s limit of 10 reports." } };
    }

    if (targetOwnerId && targetOwnerId !== userId) {
      await notify({ userId: targetOwnerId, type: "mistake_report", kind: "correction", message: `Someone suggested a correction: ${parsed.data.note.slice(0, 200)}`, link: postPage(postId) });
    }
    if (parsed.data.targetType === "app_label") revalidatePath("/admin/reports");
    else revalidatePath("/community/inbox");
    return { ok: true };
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2034") {
      return { ok: false, error: { py: "Nǐ jīntiān yǐjīng fā le shí tiáo bàogào.", en: "You’ve reached today’s limit of 10 reports." } };
    }
    console.error("[mistake-report] could not save report:", error);
    return { ok: false, error: { py: "Bàogào wèi néng bǎocún.", en: "Your report could not be saved. Please try again." } };
  }
}

export async function updateMistakeReportStatus(
  reportId: string,
  status: "fixed" | "rejected"
): Promise<MistakeReportResult> {
  const userId = await requireUserId();
  if (!(await isMistakeReportAdmin(userId))) {
    return { ok: false, error: { py: "Wúquán cāozuò.", en: "You are not allowed to do that." } };
  }

  const parsed = z.object({
    reportId: z.string().min(1).max(60),
    status: z.enum(["fixed", "rejected"]),
  }).safeParse({ reportId, status });
  if (!parsed.success) {
    return { ok: false, error: { py: "Wúxiào de bàogào.", en: "Invalid report." } };
  }

  const result = await prisma.mistakeReport.updateMany({
    where: { id: parsed.data.reportId, status: "open", targetType: "app_label" },
    data: { status: parsed.data.status },
  });
  if (result.count === 0) {
    return { ok: false, error: { py: "Bàogào yǐjīng gēngxīn huò wèi zhǎodào.", en: "Report was already updated or not found." } };
  }

  revalidatePath("/admin/reports");
  return { ok: true };
}
