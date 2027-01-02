"use server";

// What the teacher of a group (and the admin) can do there besides normal posts: a quiz, a pinned post and the cover.
// Picture posts and covers come in through app/api/community/groups, because they bring a file.
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { dayKey } from "@/lib/app-day";
import { lockedIds } from "@/lib/age-lock";
import { communityProblem } from "@/lib/community-gate";
import { rateLimitGiveBack, rateLimitTake } from "@/lib/db-rate-limit";
import { saveCover } from "@/lib/group-cover";
import { groupRights } from "@/lib/group-rights";
import { textProblem } from "@/lib/link-permission";
import { isMissingTable, NOT_READY } from "@/lib/new-tables";
import { removePictures } from "@/lib/picture-upload";
import { pinPost } from "@/lib/post-extra";
import { tellAboutNewPost } from "@/lib/post-notices";
import prisma from "@/lib/prisma";
import { isSharedQuiz, readQuizzes, saveQuiz, saveQuizAnswer, shareQuiz } from "@/lib/quiz";
import { QUIZ_LIMITS, type QuizView } from "@/lib/quiz-rules";
import { requireUserId } from "@/lib/session";

type Result = { ok: true } | { ok: false; error: string };
const id = z.string().trim().min(1).max(60);

// One text in pinyin and in English. Both are needed, and no Chinese characters.
const words = (max: number) => {
  const line = z.string().trim().min(1, "Write the pinyin and the English for every line of the quiz.").max(max).refine((text) => !/[\u3400-\u9fff]/.test(text), "Please type pinyin, not Chinese characters");
  return z.object({ py: line, en: line });
};
const quizSchema = z.object({
  groupId: id,
  question: words(QUIZ_LIMITS.question),
  options: z.array(words(QUIZ_LIMITS.answer)).min(QUIZ_LIMITS.answersMin).max(QUIZ_LIMITS.answersMax),
  correct: z.number().int().min(0),
  explanation: words(QUIZ_LIMITS.explanation),
  shared: z.boolean(),
}).refine((quiz) => quiz.correct < quiz.options.length, "Choose the right answer of your quiz.")
  .refine((quiz) => new Set(quiz.options.map((option) => option.py.toLowerCase())).size === quiz.options.length, "Two answers of your quiz are the same.");

function failed(error: unknown, what: string): { ok: false; error: string } {
  if (isMissingTable(error)) return { ok: false, error: NOT_READY };
  console.error(`[group] could not ${what}:`, error);
  return { ok: false, error: "This could not be saved. Please try again." };
}

function refresh(groupId: string) {
  revalidatePath("/community");
  revalidatePath("/community/groups");
  revalidatePath(`/community/groups/${groupId}`);
}

// Posts a quiz in a group. At most 5 a day for each person, shared ones too. A deleted quiz still counts.
export async function createQuizAction(input: unknown): Promise<Result> {
  const userId = await requireUserId();
  const parsed = quizSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check your quiz." };
  const quiz = parsed.data;
  // Permission check: only the teacher of this group and the admin.
  if (!(await groupRights(userId, quiz.groupId))?.teaches) return { ok: false, error: "Only the teacher of this group can do this." };
  const gate = await communityProblem(userId);
  if (gate) return { ok: false, error: gate };
  const problem = await textProblem(userId, [quiz.question, ...quiz.options, quiz.explanation].flatMap(({ py, en }) => [py, en]));
  if (problem) return { ok: false, error: problem };
  const today = `quiz:${userId}:${dayKey()}`;
  if (!(await rateLimitTake(today, QUIZ_LIMITS.aDay, 2 * 86_400_000)).allowed) return { ok: false, error: `You made ${QUIZ_LIMITS.aDay} quizzes today. Please come back tomorrow.` };
  try {
    const postId = await saveQuiz({ ...quiz, userId });
    after(() => tellAboutNewPost(postId));
  } catch (error) {
    await rateLimitGiveBack(today).catch(() => undefined);
    return failed(error, "save a quiz");
  }
  refresh(quiz.groupId);
  return { ok: true };
}

// The group of a quiz or post, or null when it is gone.
const placeOf = async (questionId: string) => {
  const post = await prisma.communityQuestion.findUnique({ where: { id: questionId }, select: { id: true, userId: true, groupId: true, group: { select: { ownerId: true } } } });
  return post?.groupId && post.group && !(await lockedIds()).includes(post.userId) ? { id: post.id, userId: post.userId, groupId: post.groupId, groupOwnerId: post.group.ownerId } : null;
};

// Saves one answer and gives back what this person may see now. Members may answer, and everybody else only while the quiz is shared.
export async function answerQuizAction(questionId: string, choice: number): Promise<{ ok: true; quiz: QuizView } | { ok: false; error: string }> {
  const userId = await requireUserId();
  const parsed = z.object({ questionId: id, choice: z.number().int().min(0).max(QUIZ_LIMITS.answersMax - 1) }).safeParse({ questionId, choice });
  if (!parsed.success) return { ok: false, error: "This quiz is no longer here." };
  const gate = await communityProblem(userId);
  if (gate) return { ok: false, error: gate };
  try {
    const post = await placeOf(parsed.data.questionId);
    if (!post) return { ok: false, error: "This quiz is no longer here." };
    const member = await prisma.communityGroupMember.findUnique({ where: { groupId_userId: { groupId: post.groupId, userId } }, select: { id: true } });
    if (!member && !(await isSharedQuiz(post.id))) return { ok: false, error: "This quiz is no longer here." };
    const before = (await readQuizzes(userId, [post])).get(post.id);
    // Somebody who sees the result already does not answer.
    if (before?.runs) return { ok: true, quiz: before };
    if (!(await saveQuizAnswer(userId, post.id, parsed.data.choice))) return { ok: false, error: "This quiz is no longer here." };
    const quiz = (await readQuizzes(userId, [post])).get(post.id);
    return quiz ? { ok: true, quiz } : { ok: false, error: "This quiz is no longer here." };
  } catch (error) {
    return failed(error, "save an answer");
  }
}

// Shows a quiz on the public community page, or takes it away from there. It works at once.
export async function shareQuizAction(questionId: string, shared: boolean): Promise<Result> {
  const userId = await requireUserId();
  const parsed = z.object({ questionId: id, shared: z.boolean() }).safeParse({ questionId, shared });
  if (!parsed.success) return { ok: false, error: "This quiz is no longer here." };
  try {
    const post = await placeOf(parsed.data.questionId);
    // Permission check: the teacher of the group and the admin. Taking a quiz away from the public page always works for the one who wrote it.
    const rights = post && (await groupRights(userId, post.groupId));
    if (!post || !(rights?.teaches || (!parsed.data.shared && (rights?.runs || post.userId === userId)))) return { ok: false, error: "Only the teacher of this group can do this." };
    if (!(await shareQuiz(post.id, parsed.data.shared))) return { ok: false, error: "This quiz is no longer here." };
    refresh(post.groupId);
    return { ok: true };
  } catch (error) {
    return failed(error, "share a quiz");
  }
}

// Keeps one post at the top of its group, or lets it go back to its place.
export async function pinPostAction(questionId: string, pinned: boolean): Promise<Result> {
  const userId = await requireUserId();
  const parsed = z.object({ questionId: id, pinned: z.boolean() }).safeParse({ questionId, pinned });
  if (!parsed.success) return { ok: false, error: "This post is no longer here." };
  try {
    const post = await placeOf(parsed.data.questionId);
    if (!post || !(await groupRights(userId, post.groupId))?.teaches) return { ok: false, error: "Only the teacher of this group can do this." };
    await pinPost(post.groupId, post.id, parsed.data.pinned);
    refresh(post.groupId);
    return { ok: true };
  } catch (error) {
    return failed(error, "pin a post");
  }
}

// Takes the cover of a group away. Its file is deleted after that is saved.
export async function removeGroupCoverAction(groupId: string): Promise<Result> {
  const userId = await requireUserId();
  const parsed = id.safeParse(groupId);
  // Permission check: only the person who made the group and the admin.
  if (!parsed.success || !(await groupRights(userId, parsed.data))?.runs) return { ok: false, error: "Only the teacher of this group can do this." };
  try {
    await removePictures([await saveCover(parsed.data, null)]);
  } catch (error) {
    return failed(error, "remove a cover");
  }
  refresh(parsed.data);
  return { ok: true };
}
