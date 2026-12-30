import { auth } from "@/lib/auth";
import { rateLimitTake } from "@/lib/db-rate-limit";
import prisma from "@/lib/prisma";

const MOST = 300;
const fits = (py: string, en: string) => py.length > 0 && py.length <= 40 && en.length > 0 && en.length <= 80;

// The words for the game "Match the word" (public/word-game.html): the person's own phrases, which are also the words of Review,
// and the words of the lessons they opened. The phone keeps them, so the game works without internet. Only pinyin and English are sent.
export async function GET() {
  const userId = (await auth())?.user?.id;
  if (!userId) return Response.json({ error: "Please sign in." }, { status: 401 });
  if (!(await rateLimitTake(`word-game:${userId}`, 60, 3_600_000)).allowed) return Response.json({ error: "Please try again later." }, { status: 429 });
  const [phrases, sessions] = await Promise.all([
    prisma.phrase.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: MOST, select: { pinyin: true, meaning: true } }),
    prisma.session.findMany({ where: { userId, lessonId: { not: null } }, distinct: ["lessonId"], take: 40, select: { lesson: { select: { vocabulary: true } } } }),
  ]);
  const words = new Map<string, { py: string; en: string }>();
  const add = (pinyin: unknown, meaning: unknown) => {
    if (typeof pinyin !== "string" || typeof meaning !== "string") return;
    // A long note in brackets is left out.
    const [py, en] = [pinyin.trim(), meaning.replace(/\s*\([^)]*\)/g, "").trim()];
    if (words.size < MOST && fits(py, en) && !words.has(py.toLowerCase())) words.set(py.toLowerCase(), { py, en });
  };
  for (const phrase of phrases) add(phrase.pinyin, phrase.meaning);
  for (const { lesson } of sessions) {
    if (Array.isArray(lesson?.vocabulary)) for (const word of lesson.vocabulary) if (word && typeof word === "object" && !Array.isArray(word)) add(word.pinyin, word.meaning);
  }
  return Response.json({ words: [...words.values()] });
}
