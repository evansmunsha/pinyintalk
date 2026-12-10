import Link from "next/link";
import { Bi } from "@/components/Bi";
import { Pinyin } from "@/components/Pinyin";
import { PinyinText } from "@/components/PinyinText";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { T, turnCount } from "@/lib/ui-text";
import "./history.css";

export default async function HistoryPage() {
  const userId = await requireUserId();
  const conversations = await prisma.conversation.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: {
      _count: { select: { turns: true } },
      turns: {
        orderBy: { createdAt: "asc" },
        take: 1,
        select: { heardPinyin: true, heardEnglish: true },
      },
    },
  });

  return (
    <section className="pt-history" aria-labelledby="history-title">
      {/* Title row */}
      <div className="pt-history-title">
        <h1 id="history-title">
          <Bi label={T.history} align="start" />
        </h1>
      </div>

      {/* Empty state */}
      {conversations.length === 0 ? (
        <div className="card pt-history-list">
          <Bi label={T.noConversations} align="start" />
          <Link href="/mei" className="button primary" style={{ marginTop: "0.75rem" }}>
            <Bi label={T.startTalking} />
          </Link>
        </div>
      ) : (
        <div className="pt-history-list" aria-label="Conversations">
          {conversations.map((c) => (
            <Link
              key={c.id}
              href={`/history/${c.id}`}
              className="pt-history-card"
            >
              {/* Meta: date on left, turn count on right */}
              <span className="pt-history-meta">
                <time dateTime={c.updatedAt.toISOString()} suppressHydrationWarning>
                  {c.updatedAt.toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </time>
                <span>
                  <Bi label={turnCount(c._count.turns)} />
                </span>
              </span>
              {/* First message preview */}
              <Pinyin text={c.turns[0]?.heardPinyin ?? ""} />
              <PinyinText text={c.turns[0]?.heardEnglish ?? ""} />
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
