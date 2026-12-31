import { notFound } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { HistoryLoadError } from "@/components/HistoryLoadError";
import { HistoryConversation } from "@/components/HistoryConversation";
import { fullDateLabel } from "@/lib/dates";
import { englishAfterOf } from "@/lib/english-after";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { toTurnDTO } from "@/lib/turns";
import "../history.css";

const HISTORY_LOAD_TIMEOUT_MS = 15_000;

class HistoryLoadTimeout extends Error {}

async function findConversation(userId: string, id: string) {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      prisma.conversation.findFirst({
        where: { id, userId },
        select: {
          id: true,
          createdAt: true,
          turns: {
            orderBy: { createdAt: "asc" },
            select: {
              id: true,
              createdAt: true,
              heardPinyin: true,
              heardEnglish: true,
              replyPinyin: true,
              replyEnglish: true,
              learnerAudioPath: true,
              replyZhAudioPath: true,
              replyEnAudioPath: true,
            },
          },
        },
      }),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(
          () => reject(new HistoryLoadTimeout()),
          HISTORY_LOAD_TIMEOUT_MS
        );
      }),
    ]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

// One saved conversation, with buttons to continue or delete it.
export default async function HistoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const userId = await requireUserId();
  const { id } = await params;

  let conversation;
  let englishAfter;
  try {
    [conversation, englishAfter] = await Promise.all([findConversation(userId, id), englishAfterOf(userId)]);
  } catch (error) {
    const timedOut = error instanceof HistoryLoadTimeout;
    console.error(
      timedOut
        ? "[history] conversation load timed out"
        : "[history] could not load conversation:",
      error
    );
    return <HistoryLoadError timedOut={timedOut} />;
  }
  if (!conversation) notFound();

  return (
    <section className="talk-page" aria-labelledby="history-detail-title">
      <HistoryConversation id={conversation.id} turns={conversation.turns.map(toTurnDTO)} englishAfter={englishAfter}>
        <BackLink href="/history" />
        {/* The title is short: Mei, and the day of the talk. */}
        <h1 id="history-detail-title" className="chat-head-person"><Bi label={{ py: "Mei", en: fullDateLabel(conversation.createdAt).en }} align="start" reportable={false} /></h1>
      </HistoryConversation>
    </section>
  );
}
