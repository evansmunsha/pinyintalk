import "server-only";
import { isMistakeReportAdmin } from "@/lib/admin";
import prisma from "@/lib/prisma";

// What one person may do in one group. Every page and action about covers, quizzes, pictures and pins asks here.
export type GroupRights = {
  group: { id: string; name: string; ownerId: string };
  /** The teacher who made the group, or the admin: may change the cover. */
  runs: boolean;
  /** May also make a quiz or a picture post, and pin a post. This needs the Teacher badge and a place in the group. */
  teaches: boolean;
  isMember: boolean;
};

export async function groupRights(userId: string, groupId: string): Promise<GroupRights | null> {
  const [found, user, isAdmin] = await Promise.all([
    prisma.communityGroup.findUnique({ where: { id: groupId }, select: { id: true, name: true, ownerId: true, members: { where: { userId }, select: { id: true } } } }),
    prisma.user.findUnique({ where: { id: userId }, select: { role: true } }),
    isMistakeReportAdmin(userId),
  ]);
  if (!found || !user) return null;
  const { members, ...group } = found;
  const isOwner = group.ownerId === userId;
  const isMember = members.length > 0;
  return { group, runs: isOwner || isAdmin, teaches: isMember && (isAdmin || (isOwner && user.role === "teacher")), isMember };
}
