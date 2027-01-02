import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { lockedIds } from "@/lib/age-lock";
import { ifReady } from "@/lib/new-tables";
import { readGroupCards } from "@/lib/group-cards";
import { readPostExtras } from "@/lib/post-extra";
import { hidePicture, privacyFor } from "@/lib/privacy";
import prisma from "@/lib/prisma";
import { readQuizzes } from "@/lib/quiz";
import { findQuote } from "@/lib/reply-quote";

const PERSON = { id: true, name: true, profileImageUrl: true, role: true, nativeSpeaker: true } as const;

// Reads posts with their replies and voice feedback, newest first. The Community page and the groups both use it.
// Pictures the viewer may not see (private profiles) are taken out here, so they never reach the browser.
// outsideGroup: the posts show outside of their group, like a shared quiz in the Community. Then the card of the group comes with the quiz,
// and somebody who is not in the group gets no replies and no likes, because those belong to the members.
export async function loadPosts(viewerId: string, where: Prisma.CommunityQuestionWhereInput, take: number, { outsideGroup = false }: { outsideGroup?: boolean } = {}) {
  // What people with a locked account (under 18) wrote is not shown to anybody.
  const locked = await lockedIds();
  const posts = await prisma.communityQuestion.findMany({
    where: locked.length ? { AND: [where, { userId: { notIn: locked } }] } : where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take,
    include: {
      user: { select: PERSON },
      group: { select: { name: true, ownerId: true } },
      // replyToId is read below, because the database may not have it yet.
      responses: { where: locked.length ? { OR: [{ teacherId: null }, { teacherId: { notIn: locked } }] } : undefined, orderBy: [{ createdAt: "asc" }, { id: "asc" }], omit: { replyToId: true }, include: { teacher: { select: PERSON } } },
      voiceFeedback: { where: locked.length ? { userId: { notIn: locked } } : undefined, orderBy: { createdAt: "asc" }, include: { user: { select: PERSON } } },
    },
  });
  const privacy = await privacyFor(viewerId, posts.flatMap((post) => [post.userId, ...post.responses.map((reply) => reply.teacherId), ...post.voiceFeedback.map((vote) => vote.userId)]));
  const likes = await readLikes(viewerId, posts.map((post) => post.id));
  const [quizzes, extras] = await Promise.all([
    readQuizzes(viewerId, posts.filter((post) => post.groupId).map((post) => ({ id: post.id, userId: post.userId, groupOwnerId: post.group?.ownerId }))),
    readPostExtras(posts.map((post) => post.id)),
  ]);
  const quizGroups = outsideGroup ? await readGroupCards(viewerId, [...new Set(posts.filter((post) => quizzes.has(post.id)).map((post) => post.groupId).filter((id): id is string => id !== null))]) : [];
  const replyIds = posts.flatMap((post) => post.responses.map((reply) => reply.id));
  const [replyLikes, answers] = await Promise.all([
    readReplyLikes(viewerId, replyIds),
    // Which message each reply answers. Before the database push this is empty: then there are no quotes.
    replyIds.length ? ifReady(() => prisma.teacherResponse.findMany({ where: { id: { in: replyIds }, replyToId: { not: null } }, select: { id: true, replyToId: true } }), []) : [],
  ]);
  const replyToId = new Map(answers.map((row) => [row.id, row.replyToId] as const));
  return posts.map((found) => {
    const quiz = quizzes.get(found.id) ?? null;
    const groupCard = (quiz && quizGroups.find((group) => group.id === found.groupId)) ?? null;
    const outsider = groupCard !== null && !groupCard.isMember;
    const post = outsider ? { ...found, responses: [], voiceFeedback: [] } : found;
    const quotes = post.responses.map((reply) => ({ id: reply.id, name: reply.teacher?.name ?? reply.teacherName, text: reply.examplePinyin || reply.text }));
    return {
      ...post,
      quiz,
      groupCard,
      outsider,
      picture: extras.get(post.id)?.picture ?? null,
      pinned: extras.get(post.id)?.pinned ?? false,
      likes: likes && !outsider ? { count: likes.counts.get(post.id) ?? 0, mine: likes.mine.has(post.id) } : null,
      user: hidePicture(privacy, post.user),
      responses: post.responses.map((reply) => ({ ...reply, replyTo: findQuote(quotes, replyToId.get(reply.id)), likes: replyLikes ? { count: replyLikes.counts.get(reply.id) ?? 0, mine: replyLikes.mine.has(reply.id) } : null, teacher: reply.teacher ? hidePicture(privacy, reply.teacher) : null })),
      voiceFeedback: post.voiceFeedback.map((vote) => ({ ...vote, user: hidePicture(privacy, vote.user) })),
    };
  });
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

// The same for replies. Null before the database push.
// Only numbers leave the server. Nobody can see who likes something.
async function readReplyLikes(viewerId: string, responseIds: string[]) {
  return ifReady(async () => {
    const [counted, own] = await Promise.all([
      prisma.replyLike.groupBy({ by: ["responseId"], where: { responseId: { in: responseIds } }, _count: { _all: true } }),
      prisma.replyLike.findMany({ where: { userId: viewerId, responseId: { in: responseIds } }, select: { responseId: true } }),
    ]);
    return { counts: new Map(counted.map((row) => [row.responseId, row._count._all])), mine: new Set(own.map((row) => row.responseId)) };
  }, null);
}
