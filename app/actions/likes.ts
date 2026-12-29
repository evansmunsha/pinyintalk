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
