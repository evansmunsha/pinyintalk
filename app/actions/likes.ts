"use server";

// Server action for the Like button on a post.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { BLOCK_ERROR, hasBlockBetweenUsers } from "@/lib/community-access";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { isMissingTable, NOT_READY } from "@/lib/new-tables";
import { tellAboutLike } from "@/lib/post-notices";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

// Likes a post, or takes the like away. The owner gets one line for all likes on the same post.
export async function setLikeAction(questionId: string, like: boolean): Promise<{ ok: true } | { ok: false; error: string }> {
  const userId = await requireUserId();
  const parsed = z.object({ questionId: z.string().min(1).max(60), like: z.boolean() }).safeParse({ questionId, like });
  if (!parsed.success) return { ok: false, error: "This post could not be found." };
  try {
    const post = await prisma.communityQuestion.findUnique({ where: { id: parsed.data.questionId }, select: { id: true, userId: true, groupId: true } });
    if (!post) return { ok: false, error: "This post is no longer here." };
    if (post.userId === userId) return { ok: false, error: "You cannot like your own post." };
    if (parsed.data.like) {
      // Permission check: a block in either direction stops likes, and a post in a group is only for its members.
      if (await hasBlockBetweenUsers(userId, post.userId)) return { ok: false, error: BLOCK_ERROR };
      if (post.groupId && !(await prisma.communityGroupMember.findUnique({ where: { groupId_userId: { groupId: post.groupId, userId } }, select: { id: true } }))) {
        return { ok: false, error: "Join this group first." };
      }
      const limit = await rateLimitTake(`like:${userId}`, 200, 24 * 60 * 60 * 1000);
      if (!limit.allowed) return { ok: false, error: "You liked many posts today. Please come back tomorrow." };
      // createMany with skipDuplicates: two quick taps make one like, and only a new like tells the owner.
      const made = await prisma.postLike.createMany({ data: [{ questionId: post.id, userId }], skipDuplicates: true });
      if (made.count) await tellAboutLike(post, userId);
    } else {
      await prisma.postLike.deleteMany({ where: { questionId: post.id, userId } });
      await tellAboutLike(post, null);
    }
    revalidatePath("/community");
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[likes] could not save:", error);
    return { ok: false, error: "This could not be saved. Please try again." };
  }
  return { ok: true };
}

// Likes a reply, or takes the like away. Only the number is shown.
export async function setReplyLikeAction(responseId: string, like: boolean): Promise<{ ok: true } | { ok: false; error: string }> {
  const userId = await requireUserId();
  const parsed = z.object({ responseId: z.string().min(1).max(60), like: z.boolean() }).safeParse({ responseId, like });
  if (!parsed.success) return { ok: false, error: "This reply could not be found." };
  try {
    const reply = await prisma.teacherResponse.findUnique({ where: { id: parsed.data.responseId }, select: { id: true, teacherId: true, question: { select: { groupId: true } } } });
    if (!reply) return { ok: false, error: "This reply is no longer here." };
    if (reply.teacherId === userId) return { ok: false, error: "You cannot like your own reply." };
    if (parsed.data.like) {
      // Permission check: the same rules as for a post.
      if (reply.teacherId && (await hasBlockBetweenUsers(userId, reply.teacherId))) return { ok: false, error: BLOCK_ERROR };
      const { groupId } = reply.question;
      if (groupId && !(await prisma.communityGroupMember.findUnique({ where: { groupId_userId: { groupId, userId } }, select: { id: true } }))) return { ok: false, error: "Join this group first." };
      if (!(await rateLimitTake(`like:${userId}`, 200, 24 * 60 * 60 * 1000)).allowed) return { ok: false, error: "You liked many things today. Please come back tomorrow." };
      await prisma.replyLike.createMany({ data: [{ responseId: reply.id, userId }], skipDuplicates: true });
    } else {
      await prisma.replyLike.deleteMany({ where: { responseId: reply.id, userId } });
    }
    revalidatePath("/community");
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[likes] could not save:", error);
    return { ok: false, error: "This could not be saved. Please try again." };
  }
  return { ok: true };
}
