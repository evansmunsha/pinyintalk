import "server-only";
import { del } from "@vercel/blob";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { deleteOwnAudio } from "@/lib/storage";
import { deleteVideo } from "@/lib/video";

// Deletes a person and everything they made. The database removes most rows by itself,
// but stored files must be listed first, because their addresses are only in those rows.
export async function deleteAccountAndFiles(userId: string): Promise<void> {
  const [user, turns, posts, replies, messages, teacher] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { profileImageUrl: true, email: true } }),
    prisma.conversationTurn.findMany({ where: { userId, learnerAudioPath: { not: null } }, select: { learnerAudioPath: true } }),
    prisma.communityQuestion.findMany({ where: { userId }, select: { voiceNoteUrl: true, responses: { select: { voiceNoteUrl: true } } } }),
    prisma.teacherResponse.findMany({ where: { teacherId: userId }, select: { voiceNoteUrl: true } }),
    prisma.directMessage.findMany({ where: { OR: [{ senderId: userId }, { recipientId: userId }], voiceNoteUrl: { not: null } }, select: { voiceNoteUrl: true } }),
    ifReady(() => prisma.teacherProfile.findUnique({ where: { userId }, select: { videoPath: true, pendingVideoPath: true } }), null),
  ]);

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
  ];
  const pictureToken = process.env.PROFILE_READ_WRITE_TOKEN || process.env.PROFILE_BLOB_READ_WRITE_TOKEN;
  const results = await Promise.allSettled([
    ...audio.map(deleteOwnAudio),
    deleteVideo(teacher?.videoPath),
    deleteVideo(teacher?.pendingVideoPath),
    user?.profileImageUrl && pictureToken ? del(user.profileImageUrl, { token: pictureToken }) : Promise.resolve(),
  ]);
  const failed = results.filter((result) => result.status === "rejected").length;
  if (failed) console.error(`[account] account deleted, but ${failed} stored files could not be removed.`);
}
