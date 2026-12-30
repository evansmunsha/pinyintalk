import "server-only";
import prisma from "@/lib/prisma";
import { lockedIds } from "@/lib/age-lock";
import type { LikeKind } from "@/lib/notification-kinds";

// Everything that can be liked, in one place: posts, replies to posts, teaching videos, and comments under videos.

export type LikedItem = { kind: LikeKind; id: string; ownerId: string; /** The page to open from the bell. */ link: string };

const NEWEST = { orderBy: { createdAt: "desc" } } as const;
const PERSON = { select: { user: { select: { id: true, name: true, profileImageUrl: true } } } } as const;

// The people who like one thing, newest first. Only the owner may read this list, so check the owner before you call it.
export async function readLikers(kind: LikeKind, id: string, { without = [], skip = 0, take }: { /** People to leave out, for example after a block. */ without?: string[]; skip?: number; take: number }) {
  const user = { userId: { notIn: [...without, ...(await lockedIds())] } };
  const page = { ...NEWEST, ...PERSON, skip, take };
  const rows = kind === "post" ? await prisma.postLike.findMany({ where: { questionId: id, ...user }, ...page })
    : kind === "reply" ? await prisma.replyLike.findMany({ where: { responseId: id, ...user }, ...page })
    : kind === "video" ? await prisma.teachingVideoLike.findMany({ where: { videoId: id, ...user }, ...page })
    : await prisma.teachingVideoCommentLike.findMany({ where: { commentId: id, ...user }, ...page });
  return rows.map((row) => row.user);
}

export async function countLikers(kind: LikeKind, id: string, without: string[] = []): Promise<number> {
  const user = { userId: { notIn: [...without, ...(await lockedIds())] } };
  if (kind === "post") return prisma.postLike.count({ where: { questionId: id, ...user } });
  if (kind === "reply") return prisma.replyLike.count({ where: { responseId: id, ...user } });
  if (kind === "video") return prisma.teachingVideoLike.count({ where: { videoId: id, ...user } });
  return prisma.teachingVideoCommentLike.count({ where: { commentId: id, ...user } });
}

// Who wrote or posted the thing. Null when it is gone, or when the account of the writer is deleted.
export async function likedOwner(kind: LikeKind, id: string): Promise<string | null> {
  if (kind === "post") return (await prisma.communityQuestion.findUnique({ where: { id }, select: { userId: true } }))?.userId ?? null;
  if (kind === "reply") return (await prisma.teacherResponse.findUnique({ where: { id }, select: { teacherId: true } }))?.teacherId ?? null;
  if (kind === "video") return (await prisma.teachingVideo.findUnique({ where: { id }, select: { teacherId: true } }))?.teacherId ?? null;
  return (await prisma.teachingVideoComment.findUnique({ where: { id }, select: { authorId: true } }))?.authorId ?? null;
}
