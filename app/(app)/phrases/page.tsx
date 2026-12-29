import { PhrasesShell } from "@/components/PhrasesShell";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { chineseFor } from "@/lib/speech-text";
import "./phrases.css";

export default async function PhrasesPage() {
  const userId = await requireUserId();
  const phrases = await prisma.phrase.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      pinyin: true,
      meaning: true,
      note: true,
      speechText: true,
    },
  });

  // A phrase a learner typed has only pinyin. The voice also gets the hidden Chinese words, when the app knows them.
  return <PhrasesShell phrases={phrases.map((phrase) => ({ ...phrase, speechText: phrase.speechText ?? chineseFor(phrase.pinyin) }))} />;
}
