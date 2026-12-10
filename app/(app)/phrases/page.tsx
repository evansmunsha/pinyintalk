import { PhrasesShell } from "@/components/PhrasesShell";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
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

  return <PhrasesShell phrases={phrases} />;
}
