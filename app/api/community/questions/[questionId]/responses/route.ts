import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { BLOCK_ERROR, hasBlockBetweenUsers } from "@/lib/community-access";
import { communityAudioPath, validateCommunityWav } from "@/lib/community-audio";
import { isSwitchOn } from "@/lib/app-settings";
import { teacherResponseSchema } from "@/lib/community-schemas";
import { communityProblem } from "@/lib/community-gate";
import { textProblem } from "@/lib/link-permission";
import { ifReady } from "@/lib/new-tables";
import { notify } from "@/lib/notify";
import { postPage } from "@/lib/post-notices";
import prisma from "@/lib/prisma";
import { repliesProblem } from "@/lib/reply-limit";
import { canReplyToPost } from "@/lib/reply-permission";
import { deleteAudio, saveAudio } from "@/lib/storage";

// Saves a reply to a community post, with an optional voice note. It is shown at once; nobody has to approve it.
export async function POST(request: Request, { params }: { params: Promise<{ questionId: string }> }) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  // The person must be 18 or older and have a confirmed email before writing to others. See lib/community-gate.ts.
  const gate = await communityProblem(userId);
  if (gate) return NextResponse.json({ error: gate }, { status: 403 });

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

  // A reply can answer another reply of the same post. Then a small quote of that reply shows above it.
  const replyToId = form.get("replyToId");
  const answered = typeof replyToId === "string" && replyToId
    ? await prisma.teacherResponse.findFirst({ where: { id: replyToId.slice(0, 60), questionId }, select: { id: true, teacherId: true, teacherName: true, teacher: { select: { name: true } } } })
    : null;
  if (replyToId && !answered) return NextResponse.json({ error: "This reply is no longer here." }, { status: 404 });
  // Permission check: a block with the writer of that reply stops the answer too.
  if (answered?.teacherId && answered.teacherId !== userId && (await hasBlockBetweenUsers(userId, answered.teacherId))) return NextResponse.json({ error: BLOCK_ERROR }, { status: 403 });

  const parsed = teacherResponseSchema.safeParse({
    text: form.get("text"),
    examplePinyin: form.get("examplePinyin") ?? "",
  });
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid reply." }, { status: 400 });
  // Links are only for teachers and the admin. Email addresses and phone numbers only for the admin.
  const problem = await textProblem(userId, [parsed.data.text, parsed.data.examplePinyin]);
  if (problem) return NextResponse.json({ error: problem }, { status: 403 });
  // At most 30 replies a day for each person, together with comments on videos. See lib/reply-limit.ts.
  const tooMany = await repliesProblem(userId);
  if (tooMany) return NextResponse.json({ error: tooMany }, { status: 429 });
  const audioValidation = await validateCommunityWav(form.get("audio"));
  if (!audioValidation.ok) return NextResponse.json({ error: audioValidation.error }, { status: 400 });
  const audio = audioValidation.file;

  let responseId: string | null = null;
  let audioPath: string | null = null;
  try {
    const save = (answeredId?: string) => prisma.teacherResponse.create({
      data: {
        questionId,
        teacherId: userId,
        teacherName: author.name,
        text: parsed.data.text,
        examplePinyin: parsed.data.examplePinyin || null,
        replyToId: answeredId,
      },
      select: { id: true },
    });
    // Before the database push the reply is saved without the id of the answered message.
    const response = (answered ? await ifReady(() => save(answered.id), null) : null) ?? (await save());
    responseId = response.id;

    if (audio) {
      audioPath = communityAudioPath("response", response.id);
      await saveAudio(audioPath, Buffer.from(await audio.arrayBuffer()));
      await prisma.$transaction([
        prisma.teacherResponse.update({
          where: { id: response.id },
          data: { voiceNoteUrl: audioPath },
          select: { id: true },
        }),
        prisma.communityQuestion.update({ where: { id: questionId }, data: author.role === "teacher" ? { status: "answered" } : {} }),
      ]);
    } else {
      await prisma.communityQuestion.update({ where: { id: questionId }, data: author.role === "teacher" ? { status: "answered" } : {} });
    }

    // The answered person and the owner of the post hear about it. Nobody hears it twice, or about their own words.
    // A teacher's answer has its own switch in Settings, so a person can keep only those.
    const byTeacher = author.role === "teacher";
    const writer = byTeacher ? `Teacher ${author.name}` : author.name;
    const tell = (person: string, message: string) => notify({ userId: person, type: "post_reply", kind: byTeacher ? "teacher_answer" : "reply", message, link: postPage(questionId) });
    const other = answered && answered.teacherId !== userId ? answered : null;
    if (other?.teacherId) await tell(other.teacherId, `${writer} replied to you.`);
    if (!isOwner && question.userId !== other?.teacherId) {
      await tell(question.userId, other ? `${writer} replied to ${other.teacher?.name ?? other.teacherName} under your post.` : byTeacher ? `${writer} answered your post.` : `${writer} replied to your post.`);
    }
    revalidatePath("/community");
    if (question.groupId) revalidatePath(`/community/groups/${question.groupId}`);
    return NextResponse.json({ ok: true, id: response.id });
  } catch (error) {
    if (audioPath) await deleteAudio(audioPath);
    if (responseId) {
      try {
        await prisma.teacherResponse.delete({ where: { id: responseId }, select: { id: true } });
      } catch (cleanupError) {
        console.error("[community] could not roll back teacher reply:", cleanupError);
      }
    }
    console.error("[community] could not save teacher reply:", error);
    return NextResponse.json({ error: "Could not save the reply. Please try again." }, { status: 500 });
  }
}
