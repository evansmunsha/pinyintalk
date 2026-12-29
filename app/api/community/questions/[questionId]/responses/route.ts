import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isMistakeReportAdmin } from "@/lib/admin";
import { auth } from "@/lib/auth";
import { BLOCK_ERROR, hasBlockBetweenUsers } from "@/lib/community-access";
import { communityAudioPath, validateCommunityWav } from "@/lib/community-audio";
import { isSwitchOn } from "@/lib/app-settings";
import { teacherResponseSchema } from "@/lib/community-schemas";
import { LIMITS } from "@/lib/config";
import { EMAIL_CHECK_ERROR, emailCheckBlocks } from "@/lib/email-check";
import { textProblem } from "@/lib/link-permission";
import { notify } from "@/lib/notify";
import { postPage } from "@/lib/post-notices";
import prisma from "@/lib/prisma";
import { canReplyToPost } from "@/lib/reply-permission";
import { deleteAudio, saveAudio } from "@/lib/storage";

// Saves a reply to a community post, with an optional voice note. It is shown at once; nobody has to approve it.
export async function POST(request: Request, { params }: { params: Promise<{ questionId: string }> }) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  // New accounts confirm their email before writing to others. See lib/email-check.ts.
  if (await emailCheckBlocks(userId)) return NextResponse.json({ error: EMAIL_CHECK_ERROR }, { status: 403 });

  const author = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, role: true } });
  if (!author) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  const { questionId } = await params;
  const question = await prisma.communityQuestion.findUnique({ where: { id: questionId }, select: { id: true, userId: true, groupId: true } });
  if (!question) return NextResponse.json({ error: "Question not found." }, { status: 404 });
  // Permission check: the admin's switch is read before every reply. The rule is in lib/reply-permission.ts.
  const isOwner = question.userId === userId;
  if (!canReplyToPost({ role: author.role, isOwner, learnersCanReply: await isSwitchOn("learnersCanReply") })) {
    return NextResponse.json({ error: "Only teachers and the person who posted can reply." }, { status: 403 });
  }
  // Permission check: a block in either direction stops replies.
  if (!isOwner && (await hasBlockBetweenUsers(userId, question.userId))) return NextResponse.json({ error: BLOCK_ERROR }, { status: 403 });
  if (question.groupId) {
    const membership = await prisma.communityGroupMember.findUnique({
      where: { groupId_userId: { groupId: question.groupId, userId } },
      select: { id: true },
    });
    if (!membership) return NextResponse.json({ error: "Join this group before replying." }, { status: 403 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid reply form." }, { status: 400 });
  }

  const parsed = teacherResponseSchema.safeParse({
    text: form.get("text"),
    examplePinyin: form.get("examplePinyin") ?? "",
  });
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid reply." }, { status: 400 });
  // Links are only for teachers and the admin. Email addresses and phone numbers only for the admin.
  const problem = await textProblem(userId, [parsed.data.text, parsed.data.examplePinyin]);
  if (problem) return NextResponse.json({ error: problem }, { status: 403 });
  // At most 30 replies a day for each person, counted in the database. The admin has no limit.
  const dayStart = new Date();
  dayStart.setUTCHours(0, 0, 0, 0);
  const today = await prisma.teacherResponse.count({ where: { teacherId: userId, createdAt: { gte: dayStart } } });
  if (today >= LIMITS.repliesPerDay && !(await isMistakeReportAdmin(userId))) {
    return NextResponse.json({ error: `You wrote ${LIMITS.repliesPerDay} replies today. Thank you for helping! Please come back tomorrow.` }, { status: 429 });
  }
  const audioValidation = await validateCommunityWav(form.get("audio"));
  if (!audioValidation.ok) return NextResponse.json({ error: audioValidation.error }, { status: 400 });
  const audio = audioValidation.file;

  let responseId: string | null = null;
  let audioPath: string | null = null;
  try {
    const response = await prisma.teacherResponse.create({
      data: {
        questionId,
        teacherId: userId,
        teacherName: author.name,
        text: parsed.data.text,
        examplePinyin: parsed.data.examplePinyin || null,
      },
      select: { id: true },
    });
    responseId = response.id;

    if (audio) {
      audioPath = communityAudioPath("response", response.id);
      await saveAudio(audioPath, Buffer.from(await audio.arrayBuffer()));
      await prisma.$transaction([
        prisma.teacherResponse.update({
          where: { id: response.id },
          data: { voiceNoteUrl: audioPath },
        }),
        prisma.communityQuestion.update({ where: { id: questionId }, data: author.role === "teacher" ? { status: "answered" } : {} }),
      ]);
    } else {
      await prisma.communityQuestion.update({ where: { id: questionId }, data: author.role === "teacher" ? { status: "answered" } : {} });
    }

    if (!isOwner) {
      // A teacher's answer has its own switch in Settings, so a person can keep only those.
      const byTeacher = author.role === "teacher";
      await notify({ userId: question.userId, type: "post_reply", kind: byTeacher ? "teacher_answer" : "reply", message: byTeacher ? `Teacher ${author.name} answered your post.` : `${author.name} replied to your post.`, link: postPage(questionId) });
    }
    revalidatePath("/community");
    if (question.groupId) revalidatePath(`/community/groups/${question.groupId}`);
    return NextResponse.json({ ok: true, id: response.id });
  } catch (error) {
    if (audioPath) await deleteAudio(audioPath);
    if (responseId) {
      try {
        await prisma.teacherResponse.delete({ where: { id: responseId } });
      } catch (cleanupError) {
        console.error("[community] could not roll back teacher reply:", cleanupError);
      }
    }
    console.error("[community] could not save teacher reply:", error);
    return NextResponse.json({ error: "Could not save the reply. Please try again." }, { status: 500 });
  }
}
