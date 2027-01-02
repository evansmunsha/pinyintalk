import "server-only";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { ownVisibility } from "@/lib/profile-visibility";
import { adultState } from "@/lib/adult";
import { quizzesForMyData } from "@/lib/quiz";
import { readWords } from "@/lib/say-it";
import { plansForMyData } from "@/lib/subscriptions";
import { voiceMessageSeconds } from "@/lib/voice-message";

// Everything one person wrote or saved in the app. Words that other people wrote are never here: no messages they sent,
// no replies they wrote and no notes of the admin. Used by the readable page and by the raw file for developers.
// Always call it with the id of the signed in person. The password is never read.
export async function readMyData(userId: string) {
  const [account, teacherProfile, savedStories, privacy, nativeSpeakerRequest, feedback, feedbackNames, likes, followRequests, mutes, teacherDraft, teachingVideos, videoLikes, alertPhones, videoExtras, videoComments, commentLikes, replyLikes, sayIt] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        email: true, name: true, pinyinName: true, bio: true, createdAt: true, role: true, nativeSpeaker: true, profileImageUrl: true, spokenLanguages: true, taughtLanguages: true, lessonLinks: true,
        phrases: { orderBy: { createdAt: "asc" }, select: { pinyin: true, meaning: true, note: true, createdAt: true, correctCount: true, wrongCount: true } },
        conversations: { orderBy: { createdAt: "asc" }, select: { createdAt: true, turns: { orderBy: { createdAt: "asc" }, select: { createdAt: true, heardPinyin: true, heardEnglish: true, replyPinyin: true, replyEnglish: true } } } },
        sessions: { select: { mode: true, startedAt: true, completedAt: true, questionsAnswered: true, correctAnswers: true } },
        communityQuestions: { orderBy: { createdAt: "asc" }, select: { text: true, meaning: true, level: true, createdAt: true } },
        teacherResponses: { orderBy: { createdAt: "asc" }, select: { text: true, examplePinyin: true, createdAt: true } },
        voiceFeedback: { select: { rating: true, comment: true, createdAt: true } },
        sentMessages: { orderBy: { createdAt: "asc" }, select: { id: true, text: true, voiceNoteUrl: true, createdAt: true, recipient: { select: { name: true } } } },
        following: { select: { createdAt: true, following: { select: { name: true } } } },
        groupMemberships: { select: { createdAt: true, group: { select: { name: true } } } },
        mistakeReports: { select: { exactText: true, note: true, createdAt: true } },
        teacherApplications: { select: { note: true, status: true, createdAt: true } },
      },
    }),
    ifReady(() => prisma.teacherProfile.findUnique({ where: { userId }, omit: { videoPath: true, pendingVideoPath: true } }), null),
    ifReady(() => prisma.story.findMany({ where: { userId }, orderBy: { createdAt: "asc" }, select: { lines: true, createdAt: true } }), []),
    ownVisibility(userId).then(({ visibility, hidePicture }) => ({ whoCanSeeMyProfile: visibility, hidePicture })),
    ifReady(() => prisma.nativeSpeakerRequest.findUnique({ where: { userId }, select: { status: true, createdAt: true, reviewedAt: true } }), null),
    ifReady(() => prisma.feedback.findMany({ where: { userId }, orderBy: { createdAt: "asc" }, select: { kind: true, text: true, mayShow: true, createdAt: true } }), []),
    // The name shown with a kind word is a newer field, so it is read alone. Then the feedback above never goes missing.
    ifReady(() => prisma.feedback.findMany({ where: { userId, showName: { not: null } }, select: { showName: true, createdAt: true } }), []),
    ifReady(() => prisma.postLike.findMany({ where: { userId }, select: { questionId: true, createdAt: true } }), []),
    ifReady(() => prisma.followRequest.findMany({ where: { requesterId: userId, status: "waiting" }, select: { createdAt: true, owner: { select: { name: true } } } }), []),
    ifReady(() => prisma.notificationMute.findMany({ where: { userId }, select: { kind: true } }), []),
    ifReady(() => prisma.teacherDraft.findUnique({ where: { userId }, select: { answers: true, updatedAt: true } }), null),
    ifReady(() => prisma.teachingVideo.findMany({ where: { teacherId: userId }, orderBy: { createdAt: "asc" }, select: { id: true, title: true, description: true, seconds: true, createdAt: true } }), []),
    ifReady(() => prisma.teachingVideoLike.findMany({ where: { userId }, select: { videoId: true, createdAt: true } }), []),
    // Only when each phone was added. Its secret address is never shown.
    ifReady(() => prisma.pushPhone.findMany({ where: { userId }, select: { createdAt: true } }), []),
    ifReady(() => prisma.teachingVideoExtra.findMany({ where: { video: { teacherId: userId } }, select: { videoId: true, inCommunity: true, thumbPath: true } }), []),
    ifReady(() => prisma.teachingVideoComment.findMany({ where: { authorId: userId }, orderBy: { createdAt: "asc" }, select: { text: true, createdAt: true, video: { select: { title: true } } } }), []),
    ifReady(() => prisma.teachingVideoCommentLike.findMany({ where: { userId }, select: { commentId: true, createdAt: true } }), []),
    ifReady(() => prisma.replyLike.findMany({ where: { userId }, select: { responseId: true, createdAt: true } }), []),
    ifReady(() => prisma.sayItEntry.findMany({ where: { userId }, orderBy: { createdAt: "asc" }, select: { words: true, english: true, createdAt: true } }), []),
  ]);
  if (!account) return null;
  // What the person once wrote to the admin about an age lock. The table is new, so it is read in plain SQL.
  const ageAppeals = await ifReady(() => prisma.$queryRaw<Array<{ about: string | null; text: string; createdAt: Date }>>`SELECT "about", "text", "createdAt" FROM "AgeAppeal" WHERE "userId" = ${userId} ORDER BY "createdAt" ASC`, []);
  // Only there when the person has or had a paid plan.
  const plans = await plansForMyData(userId);
  const quizzes = await quizzesForMyData(userId);
  const saidEighteenOrOlder = (await adultState(userId)) === "yes";

  // "speech" is hidden text used only to make audio, so it is left out.
  const stories = savedStories.map((story) => ({
    createdAt: story.createdAt,
    lines: Array.isArray(story.lines) ? story.lines.map((line) => { const { pinyin, english } = line as { pinyin?: string; english?: string }; return { pinyin, english }; }) : [],
  }));
  const saidSentences = sayIt.map((entry) => ({ createdAt: entry.createdAt, pinyin: readWords(entry.words).map((word) => word.py).join(" "), english: entry.english }));
  // Only the person's own recordings are here. The addresses work only while this person is signed in.
  // A message the person deleted has no words and no recording, so it is left out.
  const sentMessages = account.sentMessages.filter((message) => message.text || message.voiceNoteUrl).map(({ id, voiceNoteUrl, ...message }) => ({
    ...message,
    voiceMessage: voiceNoteUrl ? { seconds: voiceMessageSeconds(voiceNoteUrl) ?? null, address: `/api/community/messages/${id}/audio` } : null,
  }));
  const extraOf = new Map(videoExtras.map((extra) => [extra.videoId, extra] as const));
  const myVideos = teachingVideos.map(({ id, ...video }) => ({
    ...video,
    inCommunity: extraOf.get(id)?.inCommunity ?? true,
    thumbnail: extraOf.get(id)?.thumbPath ? `/api/teaching-video/${id}/thumb` : null,
  }));
  return { account: { ...account, saidEighteenOrOlder, sentMessages }, privacy, teacherProfile, nativeSpeakerRequest, feedback, feedbackNames, stories, saidSentences, likes, replyLikes, followRequests, teacherDraft, teachingVideos: myVideos, videoComments, commentLikes, videoLikes, alertPhones, ageAppeals, quizzes, ...(plans.length ? { plans } : {}), notificationsSwitchedOff: mutes.map((mute) => mute.kind) };
}
