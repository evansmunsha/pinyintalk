"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { BLOCK_ERROR, hasBlockBetweenUsers } from "@/lib/community-access";
import { communityProblem } from "@/lib/community-gate";
import { textProblem } from "@/lib/link-permission";
import { removePictures } from "@/lib/picture-upload";
import { pictureOfPost } from "@/lib/post-extra";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { deleteAudio } from "@/lib/storage";

type ActionResult =
  | { ok: true; warning?: string }
  | { ok: false; error: string };

const contentSchema = z.object({
  contentType: z.enum(["question", "response"]),
  contentId: z.string().min(1).max(60),
  text: z.string().trim().min(3).max(1000).refine((value) => !/[\u3400-\u9fff]/.test(value)),
  meaning: z.string().trim().max(1000).refine((value) => !/[\u3400-\u9fff]/.test(value)).optional(),
});

// Saves changed words of a person's own post or reply.
export async function updatePublicProfileContentAction(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = contentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the text and try again." };
  // The person must be 18 or older and have a confirmed email before writing to others. See lib/community-gate.ts.
  const gate = await communityProblem(userId);
  if (gate) return { ok: false, error: gate };
  // Links and contact details are checked here too, so they cannot be added later by editing.
  const problem = await textProblem(userId, [parsed.data.text, parsed.data.meaning]);
  if (problem) return { ok: false, error: problem };

  if (parsed.data.contentType === "question") {
    if (parsed.data.text.length > 500) return { ok: false, error: "Post text must be 500 characters or fewer." };
    if ((parsed.data.meaning?.length ?? 0) > 300) return { ok: false, error: "Post meanings must be 300 characters or fewer." };
    const post = await prisma.communityQuestion.findFirst({
      where: { id: parsed.data.contentId, userId },
      select: { id: true, groupId: true },
    });
    if (!post) return { ok: false, error: "This post is no longer available to edit." };
    await prisma.communityQuestion.update({
      where: { id: post.id },
      data: { text: parsed.data.text, meaning: parsed.data.meaning || null },
    });
    if (post.groupId) revalidatePath(`/community/groups/${post.groupId}`);
  } else {
    const response = await prisma.teacherResponse.findFirst({
      where: { id: parsed.data.contentId, teacherId: userId },
      select: { id: true, examplePinyin: true, question: { select: { groupId: true, userId: true } } },
    });
    if (!response) return { ok: false, error: "This reply is no longer available to edit." };
    // Permission check: with a block, an old reply cannot be changed either. That would be a way to keep talking.
    if (await hasBlockBetweenUsers(userId, response.question.userId)) return { ok: false, error: BLOCK_ERROR };
    if (response.examplePinyin !== null && parsed.data.text.length > 240) {
      return { ok: false, error: "Pinyin examples must be 240 characters or fewer." };
    }
    if (response.examplePinyin !== null && (parsed.data.meaning?.trim().length ?? 0) < 3) {
      return { ok: false, error: "Add the English reply before saving." };
    }
    await prisma.teacherResponse.update({
      where: { id: response.id },
      data: response.examplePinyin === null
        ? { text: parsed.data.text }
        : { examplePinyin: parsed.data.text, text: parsed.data.meaning ?? "" },
      select: { id: true },
    });
    if (response.question.groupId) revalidatePath(`/community/groups/${response.question.groupId}`);
  }

  revalidatePath(`/people/${userId}`);
  revalidatePath("/community");
  return { ok: true };
}

// Deletes a person's own post or reply and its voice notes.
export async function deletePublicProfileContentAction(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = z.object({
    contentType: z.enum(["question", "response"]),
    contentId: z.string().min(1).max(60),
  }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "This post could not be deleted." };

  let audioPaths: Array<string | null> = [];
  let groupId: string | null = null;
  if (parsed.data.contentType === "question") {
    const post = await prisma.communityQuestion.findFirst({
      where: { id: parsed.data.contentId, userId },
      select: {
        id: true,
        groupId: true,
        voiceNoteUrl: true,
        responses: { select: { voiceNoteUrl: true } },
      },
    });
    if (!post) return { ok: false, error: "This post is no longer available to delete." };
    groupId = post.groupId;
    audioPaths = [post.voiceNoteUrl, ...post.responses.map((response) => response.voiceNoteUrl)];
    const picture = await pictureOfPost(post.id);
    await prisma.communityQuestion.delete({ where: { id: post.id } });
    await removePictures([picture]);
  } else {
    const response = await prisma.teacherResponse.findFirst({
      where: { id: parsed.data.contentId, teacherId: userId },
      select: { id: true, voiceNoteUrl: true, question: { select: { groupId: true } } },
    });
    if (!response) return { ok: false, error: "This reply is no longer available to delete." };
    groupId = response.question.groupId;
    audioPaths = [response.voiceNoteUrl];
    await prisma.teacherResponse.delete({ where: { id: response.id }, select: { id: true } });
  }

  const cleanupResults = await Promise.allSettled(audioPaths.filter((path): path is string => !!path).map(deleteAudio));
  const cleanupFailed = cleanupResults.some((result) => result.status === "rejected");
  if (cleanupFailed) console.error("[community-profile] content deleted but some audio files could not be removed:", cleanupResults);

  revalidatePath(`/people/${userId}`);
  revalidatePath("/community");
  if (groupId) revalidatePath(`/community/groups/${groupId}`);
  return cleanupFailed
    ? { ok: true, warning: "The post was deleted, but some saved audio could not be removed." }
    : { ok: true };
}
