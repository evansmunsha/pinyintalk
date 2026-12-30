import "server-only";
import { lockedIds } from "@/lib/age-lock";
import { ifReady } from "@/lib/new-tables";
import { hidePicture, privacyFor } from "@/lib/privacy";
import prisma from "@/lib/prisma";
import { findQuote, type Quote } from "@/lib/reply-quote";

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
  /** Only on an answer to another answer: the message it answers. */
  replyTo: Quote | "deleted" | null;
};

// The comments under one video, newest first, each with its answers, oldest first. Null before the database push.
// Pictures this viewer may not see are taken out here. Only the number of likes leaves the server, never the names.
export async function loadVideoComments(viewerId: string, videoId: string): Promise<Array<VideoComment & { answers: VideoComment[] }> | null> {
  const shown = { authorId: { notIn: await lockedIds() } };
  const rows = await ifReady(() => prisma.teachingVideoComment.findMany({
    where: { videoId, parentId: null, ...shown }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: MOST,
    select: { ...FIELDS, replies: { where: shown, orderBy: [{ createdAt: "asc" }, { id: "asc" }], take: MOST, select: FIELDS } },
  }), null);
  if (!rows) return null;
  const all = rows.flatMap((row) => [row, ...row.replies]);
  const answerIds = rows.flatMap((row) => row.replies.map((reply) => reply.id));
  const [privacy, mine, links] = await Promise.all([
    privacyFor(viewerId, all.map((row) => row.author.id)),
    prisma.teachingVideoCommentLike.findMany({ where: { userId: viewerId, commentId: { in: all.map((row) => row.id) } }, select: { commentId: true } }),
    // Which message each answer is for. Before the database push this is empty: then there are no quotes, and everything else works.
    answerIds.length ? ifReady(() => prisma.teachingVideoComment.findMany({ where: { id: { in: answerIds }, replyToId: { not: null } }, select: { id: true, replyToId: true } }), []) : [],
  ]);
  const replyToId = new Map(links.map((row) => [row.id, row.replyToId] as const));
  const liked = new Set(mine.map((row) => row.commentId));
  const clean = (row: (typeof rows)[number]["replies"][number]): Omit<VideoComment, "replyTo"> =>
    ({ id: row.id, text: row.text, createdAt: row.createdAt, author: hidePicture(privacy, row.author), likes: { count: row._count.likes, mine: liked.has(row.id) } });
  return rows.map((row) => {
    const quotes = row.replies.map((reply) => ({ id: reply.id, name: reply.author.name, text: reply.text }));
    return { ...clean(row), replyTo: null, answers: row.replies.map((reply) => ({ ...clean(reply), replyTo: findQuote(quotes, replyToId.get(reply.id)) })) };
  });
}
