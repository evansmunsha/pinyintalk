import { auth } from "@/lib/auth";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { ownPrivacy } from "@/lib/privacy";

// "Download my data": one file with everything this person saved. Only their own data, never the password.
export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return Response.json({ error: "Please sign in." }, { status: 401 });
  // This reads many tables, so it is limited to 5 times a day.
  const limit = await rateLimitTake(`export:${userId}`, 5, 24 * 60 * 60 * 1000);
  if (!limit.allowed) return Response.json({ error: "You can download your data 5 times a day. Please try tomorrow." }, { status: 429 });

  const [account, teacherProfile, stories, privacy, nativeSpeakerRequest, feedback] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        email: true, name: true, pinyinName: true, bio: true, createdAt: true, role: true, nativeSpeaker: true, profileImageUrl: true, spokenLanguages: true, taughtLanguages: true, lessonLinks: true,
        phrases: { select: { pinyin: true, meaning: true, note: true, createdAt: true, correctCount: true, wrongCount: true } },
        conversations: { select: { createdAt: true, turns: { select: { createdAt: true, heardPinyin: true, heardEnglish: true, replyPinyin: true, replyEnglish: true } } } },
        sessions: { select: { mode: true, startedAt: true, completedAt: true, questionsAnswered: true, correctAnswers: true } },
        communityQuestions: { select: { text: true, meaning: true, level: true, createdAt: true } },
        teacherResponses: { select: { text: true, examplePinyin: true, createdAt: true } },
        voiceFeedback: { select: { rating: true, comment: true, createdAt: true } },
        sentMessages: { select: { text: true, createdAt: true, recipient: { select: { name: true } } } },
        receivedMessages: { select: { text: true, createdAt: true, sender: { select: { name: true } } } },
        following: { select: { createdAt: true, following: { select: { name: true } } } },
        groupMemberships: { select: { createdAt: true, group: { select: { name: true } } } },
        mistakeReports: { select: { exactText: true, note: true, createdAt: true } },
        teacherApplications: { select: { note: true, status: true, createdAt: true, reviewMessage: true } },
      },
    }),
    ifReady(() => prisma.teacherProfile.findUnique({ where: { userId }, omit: { videoPath: true, pendingVideoPath: true } }), null),
    ifReady(() => prisma.story.findMany({ where: { userId }, select: { lines: true, createdAt: true } }), []),
    ownPrivacy(userId),
    ifReady(() => prisma.nativeSpeakerRequest.findUnique({ where: { userId }, select: { status: true, message: true, createdAt: true, reviewedAt: true } }), null),
    ifReady(() => prisma.feedback.findMany({ where: { userId }, select: { kind: true, text: true, mayShow: true, createdAt: true } }), []),
  ]);
  if (!account) return Response.json({ error: "Your account could not be found." }, { status: 404 });

  // "speech" is hidden text used only to make audio, so it is left out of the file.
  const cleanStories = stories.map((story) => ({
    createdAt: story.createdAt,
    lines: Array.isArray(story.lines) ? story.lines.map((line) => { const { pinyin, english } = line as { pinyin?: string; english?: string }; return { pinyin, english }; }) : [],
  }));
  return new Response(JSON.stringify({ downloadedAt: new Date(), account, privacy, teacherProfile, nativeSpeakerRequest, feedback, stories: cleanStories }, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="pinyin-talk-my-data.json"' },
  });
}
