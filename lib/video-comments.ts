import "server-only";
import { ifReady } from "@/lib/new-tables";
import { hidePicture, privacyFor } from "@/lib/privacy";
import prisma from "@/lib/prisma";

const FIELDS = {
  id: true, text: true, createdAt: true,
  author: { select: { id: true, name: true, profileImageUrl: true, role: true, nativeSpeaker: true } },
  _count: { select: { likes: true } },
} as const;
const MOST = 100;

export type VideoComment = {
  id: string;
  text: string;
  createdAt: Date;
  author: { id: string; name: string; profileImageUrl: string | null; role: string; nativeSpeaker: boolean };
  likes: { count: number; mine: boolean };
  /** Only on an answer to another answer: the person it is for. */
  replyTo: string | null;
};

// The comments under one video, newest first, each with its answers, oldest first. Null before the database push.
// Pictures this viewer may not see are taken out here. Only the number of likes leaves the server, never the names.
export async function loadVideoComments(viewerId: string, videoId: string): Promise<Array<VideoComment & { answers: VideoComment[] }> | null> {
  const rows = await ifReady(() => prisma.teachingVideoComment.findMany({
    where: { videoId, parentId: null }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: MOST,
    select: { ...FIELDS, replies: { orderBy: [{ createdAt: "asc" }, { id: "asc" }], take: MOST, select: FIELDS } },
  }), null);
  if (!rows) return null;
  const all = rows.flatMap((row) => [row, ...row.replies]);
  const answerIds = rows.flatMap((row) => row.replies.map((reply) => reply.id));
  const [privacy, mine, names] = await Promise.all([
    privacyFor(viewerId, all.map((row) => row.author.id)),
    prisma.teachingVideoCommentLike.findMany({ where: { userId: viewerId, commentId: { in: all.map((row) => row.id) } }, select: { commentId: true } }),
    // Before the database push there are no names here, and everything else works.
    answerIds.length ? ifReady(() => prisma.teachingVideoCommentAnswer.findMany({ where: { commentId: { in: answerIds } }, select: { commentId: true, person: { select: { name: true } } } }), []) : [],
  ]);
  const replyTo = new Map(names.map((row) => [row.commentId, row.person.name] as const));
  const liked = new Set(mine.map((row) => row.commentId));
  const clean = (row: (typeof rows)[number]["replies"][number]): VideoComment =>
    ({ id: row.id, text: row.text, createdAt: row.createdAt, author: hidePicture(privacy, row.author), likes: { count: row._count.likes, mine: liked.has(row.id) }, replyTo: replyTo.get(row.id) ?? null });
  return rows.map((row) => ({ ...clean(row), answers: row.replies.map(clean) }));
}
