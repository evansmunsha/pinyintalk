import Link from "next/link";
import { notFound } from "next/navigation";
import { Bi } from "@/components/Bi";
import { HistoryLoadError } from "@/components/HistoryLoadError";
import { HistoryConversation } from "@/components/HistoryConversation";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { toTurnDTO } from "@/lib/turns";
import { T } from "@/lib/ui-text";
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

export default async function HistoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const userId = await requireUserId();
  const { id } = await params;

  let conversation;
  try {
    conversation = await findConversation(userId, id);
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
    <section className="pt-history-detail pt-drill-page" aria-labelledby="history-detail-title">
      {/* Heading row: "History" title on left, Back button on right */}
      <div className="pt-history-detail-heading">
        <div className="pt-history-detail-title">
          <h1 id="history-detail-title">
            <Bi label={T.history} align="start" />
          </h1>
        </div>
        <div className="pt-history-detail-control">
          <Link href="/history" className="button pt-history-back">
            <Bi label={T.back} />
          </Link>
        </div>
      </div>

      {/* Date */}
      <p className="pt-history-date">
        <time
          dateTime={conversation.createdAt.toISOString()}
          suppressHydrationWarning
        >
          {conversation.createdAt.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </time>
      </p>

      {/* Continue + Delete actions, plus the message thread */}
      <HistoryConversation
        id={conversation.id}
        turns={conversation.turns.map(toTurnDTO)}
      />
    </section>
  );
}
