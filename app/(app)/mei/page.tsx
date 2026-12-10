import Link from "next/link";
import { Bi } from "@/components/Bi";
import { MeiChat } from "@/components/MeiChat";
import { TalkConversation } from "@/components/TalkConversation";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { toTurnDTO } from "@/lib/turns";
import { T, messagesLeft } from "@/lib/ui-text";
import { meiRemaining } from "@/lib/usage";
import "./mei.css";

export default async function MeiPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string; mode?: string }>;
}) {
  const userId = await requireUserId();
  const { c, mode } = await searchParams;

  const [user, remaining] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, englishAfterChinese: true },
    }),
    meiRemaining(userId),
  ]);

  const englishAfter = user?.englishAfterChinese ?? true;
  const typing = mode === "type";

  // Load an existing conversation if one is requested.
  const conversation = c
    ? await prisma.conversation.findFirst({
        where: { id: c, userId },
        include: { turns: { orderBy: { createdAt: "asc" } } },
      })
    : null;

  // Tab hrefs preserve the conversation id when switching modes.
  const talkHref = conversation ? `/mei?c=${conversation.id}` : "/mei";
  const typeHref = conversation
    ? `/mei?mode=type&c=${conversation.id}`
    : "/mei?mode=type";

  return (
    <section className="pt-mei" aria-labelledby="mei-title">
      {/* Page heading */}
      <div className="pt-mei-heading">
        <h1 id="mei-title">
          <Bi label={{ py: "Mei", en: "Talk with Mei" }} align="start" />
        </h1>
      </div>

      {/* Mode tabs — Talk and Type */}
      <div className="pt-mei-controls" role="tablist" aria-label="Conversation mode">
        <div className="pt-mei-control">
          <Link
            href={talkHref}
            role="tab"
            aria-selected={!typing}
            className={`button${!typing ? " pt-mei-selected" : ""}`}
          >
            <Bi label={T.talkMode} />
          </Link>
        </div>
        <div className="pt-mei-control">
          <Link
            href={typeHref}
            role="tab"
            aria-selected={typing}
            className={`button${typing ? " pt-mei-selected" : ""}`}
          >
            <Bi label={T.typeMode} />
          </Link>
        </div>
        <div className="pt-mei-control">
          <Link href="/mei" className="button pt-mei-new">
            <Bi label={T.newConversation} />
          </Link>
        </div>
      </div>

      {/* Messages remaining */}
      <div className="pt-mei-count">
        <Bi label={messagesLeft(remaining)} />
      </div>

      {/* Conversation area — real actions wired inside each component */}
      {typing ? (
        <MeiChat
          key={conversation?.id ?? "new"}
          initialTurns={
            conversation ? conversation.turns.map(toTurnDTO) : []
          }
          initialConversationId={conversation?.id ?? null}
          remainingStart={remaining}
          englishAfter={englishAfter}
        />
      ) : (
        <TalkConversation
          key={conversation?.id ?? "new"}
          initialTurns={
            conversation ? conversation.turns.map(toTurnDTO) : []
          }
          initialConversationId={conversation?.id ?? null}
          remainingStart={remaining}
          englishAfter={englishAfter}
        />
      )}
    </section>
  );
}
