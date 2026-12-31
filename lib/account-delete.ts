import "server-only";
import { nativeProofPath } from "@/lib/native-speaker";
import prisma from "@/lib/prisma";
import { deleteAllPictures } from "@/lib/profile-picture";
import { deleteOwnAudio } from "@/lib/storage";
import { stopPlansOf } from "@/lib/subscriptions";
import { removeAllTeachingVideos } from "@/lib/teaching-videos";
import { deleteAllVideos } from "@/lib/video";

// Deletes a person and everything they made. The database removes most rows by itself,
// but stored files must be listed first, because their addresses are only in those rows.
export async function deleteAccountAndFiles(userId: string): Promise<void> {
  const [turns, posts, replies, messages] = await Promise.all([
    prisma.conversationTurn.findMany({ where: { userId, learnerAudioPath: { not: null } }, select: { learnerAudioPath: true } }),
    prisma.communityQuestion.findMany({ where: { userId }, select: { voiceNoteUrl: true, responses: { select: { voiceNoteUrl: true } } } }),
    prisma.teacherResponse.findMany({ where: { teacherId: userId }, select: { voiceNoteUrl: true } }),
    prisma.directMessage.findMany({ where: { OR: [{ senderId: userId }, { recipientId: userId }], voiceNoteUrl: { not: null } }, select: { voiceNoteUrl: true } }),
  ]);

  // A paid plan is stopped first. Does nothing when there is none.
  await stopPlansOf(userId);

  await prisma.$transaction([
    // Replies would otherwise stay with the person's name on them.
    prisma.teacherResponse.deleteMany({ where: { teacherId: userId } }),
    prisma.user.delete({ where: { id: userId }, select: { id: true } }),
  ]);

  const audio = [
    ...turns.map((turn) => turn.learnerAudioPath),
    ...posts.flatMap((post) => [post.voiceNoteUrl, ...post.responses.map((reply) => reply.voiceNoteUrl)]),
    ...replies.map((reply) => reply.voiceNoteUrl),
    ...messages.map((message) => message.voiceNoteUrl),
    // The voice note for the Native speaker badge. Nothing happens when there is none.
    nativeProofPath(userId),
  ];
  const results = await Promise.allSettled([
    ...audio.map(deleteOwnAudio),
    deleteAllVideos(userId),
    deleteAllPictures(userId),
    // The rows are gone already. This removes the files.
    removeAllTeachingVideos(userId),
  ]);
  const failed = results.filter((result) => result.status === "rejected").length;
  if (failed) console.error(`[account] account deleted, but ${failed} stored files could not be removed.`);
}
