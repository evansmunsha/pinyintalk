import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { ifReady } from "@/lib/new-tables";
import { hidePicture, privacyFor } from "@/lib/privacy";
import prisma from "@/lib/prisma";

const PERSON = { id: true, name: true, profileImageUrl: true, role: true, nativeSpeaker: true } as const;

// Reads posts with their replies and voice feedback, newest first. The Community page and the groups both use it.
// Pictures the viewer may not see (private profiles) are taken out here, so they never reach the browser.
export async function loadPosts(viewerId: string, where: Prisma.CommunityQuestionWhereInput, take: number) {
  const posts = await prisma.communityQuestion.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take,
    include: {
      user: { select: PERSON },
      group: { select: { name: true } },
      responses: { orderBy: { createdAt: "asc" }, include: { teacher: { select: PERSON } } },
      voiceFeedback: { orderBy: { createdAt: "asc" }, include: { user: { select: PERSON } } },
    },
  });
  const privacy = await privacyFor(viewerId, posts.flatMap((post) => [post.userId, ...post.responses.map((reply) => reply.teacherId), ...post.voiceFeedback.map((vote) => vote.userId)]));
  const likes = await readLikes(viewerId, posts.map((post) => post.id));
  return posts.map((post) => ({
    ...post,
    likes: likes ? { count: likes.counts.get(post.id) ?? 0, mine: likes.mine.has(post.id) } : null,
    user: hidePicture(privacy, post.user),
    responses: post.responses.map((reply) => ({ ...reply, teacher: reply.teacher ? hidePicture(privacy, reply.teacher) : null })),
    voiceFeedback: post.voiceFeedback.map((vote) => ({ ...vote, user: hidePicture(privacy, vote.user) })),
  }));
}

// How many likes each post has, and which ones this viewer likes. Null before the database push: then no Like button shows.
export async function readLikes(viewerId: string, questionIds: string[]) {
  return ifReady(async () => {
    const [counted, own] = await Promise.all([
      prisma.postLike.groupBy({ by: ["questionId"], where: { questionId: { in: questionIds } }, _count: { _all: true } }),
      prisma.postLike.findMany({ where: { userId: viewerId, questionId: { in: questionIds } }, select: { questionId: true } }),
    ]);
    return { counts: new Map(counted.map((row) => [row.questionId, row._count._all])), mine: new Set(own.map((row) => row.questionId)) };
  }, null);
}

// The people who like one post, newest first. The name of a person hidden from this viewer (a private profile or a block)
// stays, with the badge, but without the picture and the way to the profile.
export async function loadLikers(viewerId: string, questionId: string, blockedIds: ReadonlySet<string>) {
  const rows = await ifReady(() => prisma.postLike.findMany({ where: { questionId }, orderBy: { createdAt: "desc" }, take: 100, select: { user: { select: PERSON } } }), []);
  const privacy = await privacyFor(viewerId, rows.map((row) => row.user.id));
  return rows.map(({ user }) => {
    const hidden = privacy.limited.has(user.id) || blockedIds.has(user.id);
    return { ...user, hidden, profileImageUrl: hidden ? null : user.profileImageUrl };
  });
}
