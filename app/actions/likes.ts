"use server";

// Server actions for likes on posts and replies, and the list of people who liked something.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { BLOCK_ERROR, getBlockedIds, hasBlockBetweenUsers } from "@/lib/community-access";
import { communityProblem } from "@/lib/community-gate";
import { LIMITS } from "@/lib/config";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { isMissingTable, NOT_READY } from "@/lib/new-tables";
import { likedOwner, readLikers } from "@/lib/likes";
import { LIKE_KINDS, type LikeKind } from "@/lib/notification-kinds";
import { postPage, tellAboutLike } from "@/lib/post-notices";
import { hidePicture, privacyFor } from "@/lib/privacy";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

const nameOf = async (id: string) => ({ id, name: (await prisma.user.findUniqueOrThrow({ where: { id }, select: { name: true } })).name });

// Likes a post, or takes the like away. The owner gets one line for all likes on the same post.
export async function setLikeAction(questionId: string, like: boolean): Promise<{ ok: true } | { ok: false; error: string }> {
  const userId = await requireUserId();
  const parsed = z.object({ questionId: z.string().min(1).max(60), like: z.boolean() }).safeParse({ questionId, like });
  if (!parsed.success) return { ok: false, error: "This post could not be found." };
  try {
    const post = await prisma.communityQuestion.findUnique({ where: { id: parsed.data.questionId }, select: { id: true, userId: true, groupId: true } });
    if (!post) return { ok: false, error: "This post is no longer here." };
    if (post.userId === userId) return { ok: false, error: "You cannot like your own post." };
    const item = { kind: "post", id: post.id, ownerId: post.userId, link: postPage(post.id) } as const;
    if (parsed.data.like) {
      const gate = await communityProblem(userId);
      if (gate) return { ok: false, error: gate };
      // Permission check: a block in either direction stops likes, and a post in a group is only for its members.
      if (await hasBlockBetweenUsers(userId, post.userId)) return { ok: false, error: BLOCK_ERROR };
      if (post.groupId && !(await prisma.communityGroupMember.findUnique({ where: { groupId_userId: { groupId: post.groupId, userId } }, select: { id: true } }))) {
        return { ok: false, error: "Join this group first." };
      }
      const limit = await rateLimitTake(`like:${userId}`, 200, 24 * 60 * 60 * 1000);
      if (!limit.allowed) return { ok: false, error: "You liked many posts today. Please come back tomorrow." };
      // createMany with skipDuplicates: two quick taps make one like, and only a new like tells the owner.
      const made = await prisma.postLike.createMany({ data: [{ questionId: post.id, userId }], skipDuplicates: true });
      if (made.count) await tellAboutLike(item, await nameOf(userId), true);
    } else {
      const gone = await prisma.postLike.deleteMany({ where: { questionId: post.id, userId } });
      if (gone.count) await tellAboutLike(item, await nameOf(userId), false);
    }
    revalidatePath("/community");
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[likes] could not save:", error);
    return { ok: false, error: "This could not be saved. Please try again." };
  }
  return { ok: true };
}

// Likes a reply, or takes the like away. Other people see only the number. The owner gets a line in the bell.
export async function setReplyLikeAction(responseId: string, like: boolean): Promise<{ ok: true } | { ok: false; error: string }> {
  const userId = await requireUserId();
  const parsed = z.object({ responseId: z.string().min(1).max(60), like: z.boolean() }).safeParse({ responseId, like });
  if (!parsed.success) return { ok: false, error: "This reply could not be found." };
  try {
    const reply = await prisma.teacherResponse.findUnique({ where: { id: parsed.data.responseId }, select: { id: true, teacherId: true, questionId: true, question: { select: { groupId: true } } } });
    if (!reply) return { ok: false, error: "This reply is no longer here." };
    if (reply.teacherId === userId) return { ok: false, error: "You cannot like your own reply." };
    const item = reply.teacherId ? { kind: "reply", id: reply.id, ownerId: reply.teacherId, link: `${postPage(reply.questionId)}#reply-${reply.id}` } as const : null;
    if (parsed.data.like) {
      const gate = await communityProblem(userId);
      if (gate) return { ok: false, error: gate };
      // Permission check: the same rules as for a post.
      if (reply.teacherId && (await hasBlockBetweenUsers(userId, reply.teacherId))) return { ok: false, error: BLOCK_ERROR };
      const { groupId } = reply.question;
      if (groupId && !(await prisma.communityGroupMember.findUnique({ where: { groupId_userId: { groupId, userId } }, select: { id: true } }))) return { ok: false, error: "Join this group first." };
      if (!(await rateLimitTake(`like:${userId}`, 200, 24 * 60 * 60 * 1000)).allowed) return { ok: false, error: "You liked many things today. Please come back tomorrow." };
      const made = await prisma.replyLike.createMany({ data: [{ responseId: reply.id, userId }], skipDuplicates: true });
      if (made.count && item) await tellAboutLike(item, await nameOf(userId), true);
    } else {
      const gone = await prisma.replyLike.deleteMany({ where: { responseId: reply.id, userId } });
      if (gone.count && item) await tellAboutLike(item, await nameOf(userId), false);
    }
    revalidatePath("/community");
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[likes] could not save:", error);
    return { ok: false, error: "This could not be saved. Please try again." };
  }
  return { ok: true };
}

export type Liker = { id: string; name: string; profileImageUrl: string | null };

// The people who liked one thing, newest first. Only the owner of the thing may read it.
export async function listLikersAction(kind: LikeKind, id: string, skip: number): Promise<{ ok: true; people: Liker[]; more: boolean } | { ok: false; error: string }> {
  const userId = await requireUserId();
  const parsed = z.object({ kind: z.enum(LIKE_KINDS), id: z.string().min(1).max(60), skip: z.number().int().min(0).max(10_000) }).safeParse({ kind, id, skip });
  if (!parsed.success) return { ok: false, error: "This could not be found." };
  try {
    // Permission check: only the owner.
    if ((await likedOwner(parsed.data.kind, parsed.data.id)) !== userId) return { ok: false, error: "This is no longer here." };
    const found = await readLikers(parsed.data.kind, parsed.data.id, { without: await getBlockedIds(userId), skip: parsed.data.skip, take: LIMITS.likersPerPage + 1 });
    const people = found.slice(0, LIMITS.likersPerPage);
    const privacy = await privacyFor(userId, people.map((person) => person.id));
    return { ok: true, people: people.map((person) => hidePicture(privacy, person)), more: found.length > people.length };
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[likes] could not read the list:", error);
    return { ok: false, error: "This did not work. Please try again." };
  }
}
