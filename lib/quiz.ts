import "server-only";
import { isMistakeReportAdmin } from "@/lib/admin";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import type { QuizView } from "@/lib/quiz-rules";
import type { Label } from "@/lib/ui-text";

// Quizzes of teachers. The question is a normal post, and the rest is in the two new tables Quiz and QuizAnswer, read and written
// only here, in plain SQL. While they are not in the database, nobody can make a quiz and nothing shows.

type Row = { id: string; options: unknown; correct: number; explanationPy: string; explanationEn: string; shared: boolean };

export const quizzesReady = async (): Promise<boolean> => (await ifReady(() => prisma.$queryRaw`SELECT 1 FROM "QuizAnswer" a JOIN "Quiz" q ON q."questionId" = a."questionId" LIMIT 1`, null)) !== null;

function asOptions(value: unknown): Label[] {
  const list: unknown = typeof value === "string" ? JSON.parse(value) : value;
  return Array.isArray(list) ? list.map((item: { py?: unknown; en?: unknown }) => ({ py: String(item?.py ?? ""), en: String(item?.en ?? "") })) : [];
}

// The quizzes among these posts, as this person may see them. The right answer leaves the server only when they answered already.
export async function readQuizzes(viewerId: string, posts: Array<{ id: string; userId: string; groupOwnerId?: string }>): Promise<Map<string, QuizView>> {
  const ids = posts.map((post) => post.id);
  if (ids.length === 0) return new Map();
  const rows = await ifReady(() => prisma.$queryRaw<Row[]>`
    SELECT "questionId" AS "id", "options", "correct", "explanationPy", "explanationEn", "shared" FROM "Quiz" WHERE "questionId" = ANY(${ids})`, []);
  if (rows.length === 0) return new Map();
  const found = rows.map((row) => row.id);
  const [answers, own, isAdmin] = await Promise.all([
    prisma.$queryRaw<Array<{ id: string; choice: number; count: number }>>`
      SELECT "questionId" AS "id", "choice", COUNT(*)::int AS "count" FROM "QuizAnswer" WHERE "questionId" = ANY(${found}) GROUP BY "questionId", "choice"`,
    prisma.$queryRaw<Array<{ id: string; choice: number }>>`SELECT "questionId" AS "id", "choice" FROM "QuizAnswer" WHERE "questionId" = ANY(${found}) AND "userId" = ${viewerId}`,
    isMistakeReportAdmin(viewerId),
  ]);
  const byId = new Map(posts.map((post) => [post.id, post]));
  const mineOf = new Map(own.map((row) => [row.id, row.choice]));
  return new Map(rows.map((row) => {
    const post = byId.get(row.id);
    const options = asOptions(row.options);
    const mine = mineOf.get(row.id) ?? null;
    const runs = isAdmin || post?.userId === viewerId || post?.groupOwnerId === viewerId;
    const counts = options.map((_, index) => answers.find((answer) => answer.id === row.id && answer.choice === index)?.count ?? 0);
    const result = runs || mine !== null ? { correct: row.correct, explanation: { py: row.explanationPy, en: row.explanationEn }, counts } : null;
    return [row.id, { options, mine, result, runs, shared: row.shared }] as const;
  }));
}

// For the public community page: the quizzes a teacher shows there, and quizzes that must never show there because their group is gone.
export async function publicQuizIds(): Promise<{ shared: string[]; homeless: string[] }> {
  const rows = await ifReady(() => prisma.$queryRaw<Array<{ id: string; homeless: boolean }>>`
    SELECT z."questionId" AS "id", q."groupId" IS NULL AS "homeless" FROM "Quiz" z JOIN "CommunityQuestion" q ON q."id" = z."questionId"
    WHERE z."shared" OR q."groupId" IS NULL ORDER BY q."createdAt" DESC LIMIT 1000`, []);
  return { shared: rows.filter((row) => !row.homeless).map((row) => row.id), homeless: rows.filter((row) => row.homeless).map((row) => row.id) };
}

// Is this post a quiz that everybody in the community may open and answer?
export async function isSharedQuiz(questionId: string): Promise<boolean> {
  const rows = await ifReady(() => prisma.$queryRaw<Array<{ shared: boolean }>>`
    SELECT z."shared" FROM "Quiz" z JOIN "CommunityQuestion" q ON q."id" = z."questionId" WHERE z."questionId" = ${questionId} AND q."groupId" IS NOT NULL`, []);
  return rows[0]?.shared ?? false;
}

export type NewQuiz = { userId: string; groupId: string; question: Label; options: Label[]; correct: number; explanation: Label; shared: boolean };

// Saves the post and its quiz together, so there is never one without the other. Gives the id of the post.
export async function saveQuiz(quiz: NewQuiz): Promise<string> {
  return prisma.$transaction(async (tx) => {
    const post = await tx.communityQuestion.create({ data: { userId: quiz.userId, text: quiz.question.py, meaning: quiz.question.en, level: "", groupId: quiz.groupId }, select: { id: true } });
    await tx.$executeRaw`
      INSERT INTO "Quiz" ("questionId", "options", "correct", "explanationPy", "explanationEn", "shared", "createdAt")
      VALUES (${post.id}, ${JSON.stringify(quiz.options)}::jsonb, ${quiz.correct}, ${quiz.explanation.py}, ${quiz.explanation.en}, ${quiz.shared}, ${new Date()})`;
    return post.id;
  });
}

// Saves an answer. The first one counts: a second tap changes nothing. False when there is no such answer in this quiz.
export async function saveQuizAnswer(userId: string, questionId: string, choice: number): Promise<boolean> {
  const rows = await prisma.$queryRaw<Array<{ options: unknown }>>`SELECT "options" FROM "Quiz" WHERE "questionId" = ${questionId}`;
  if (!rows[0] || choice >= asOptions(rows[0].options).length) return false;
  await prisma.$executeRaw`
    INSERT INTO "QuizAnswer" ("questionId", "userId", "choice", "createdAt") VALUES (${questionId}, ${userId}, ${choice}, ${new Date()})
    ON CONFLICT ("questionId", "userId") DO NOTHING`;
  return true;
}

export async function shareQuiz(questionId: string, shared: boolean): Promise<boolean> {
  return (await prisma.$executeRaw`UPDATE "Quiz" SET "shared" = ${shared} WHERE "questionId" = ${questionId}`) > 0;
}

// For "My data": the quizzes this person made and the answers they gave.
export async function quizzesForMyData(userId: string) {
  const [made, answered] = await Promise.all([
    ifReady(() => prisma.$queryRaw<Array<{ question: string; options: unknown; explanationPy: string; explanationEn: string; createdAt: Date }>>`
      SELECT q."text" AS "question", z."options", z."explanationPy", z."explanationEn", z."createdAt" FROM "Quiz" z JOIN "CommunityQuestion" q ON q."id" = z."questionId" WHERE q."userId" = ${userId} ORDER BY z."createdAt" ASC`, []),
    ifReady(() => prisma.$queryRaw<Array<{ options: unknown; choice: number; createdAt: Date }>>`
      SELECT z."options", a."choice", a."createdAt" FROM "QuizAnswer" a JOIN "Quiz" z ON z."questionId" = a."questionId" WHERE a."userId" = ${userId} ORDER BY a."createdAt" ASC`, []),
  ]);
  return {
    made: made.map((row) => ({ ...row, options: asOptions(row.options) })),
    answered: answered.map(({ options, choice, createdAt }) => ({ answer: asOptions(options)[choice] ?? null, createdAt })),
  };
}
