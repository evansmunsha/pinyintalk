import "server-only";
import type { Prisma } from "@/generated/prisma/client";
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
  return posts.map((post) => ({
    ...post,
    user: hidePicture(privacy, post.user),
    responses: post.responses.map((reply) => ({ ...reply, teacher: reply.teacher ? hidePicture(privacy, reply.teacher) : null })),
    voiceFeedback: post.voiceFeedback.map((vote) => ({ ...vote, user: hidePicture(privacy, vote.user) })),
  }));
}
