import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Bi } from "@/components/Bi";
import { Pinyin } from "@/components/Pinyin";
import { PinyinText } from "@/components/PinyinText";
import { fullDateLabel } from "@/lib/dates";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { T, turnCount } from "@/lib/ui-text";
import "./history.css";

// The list of saved conversations with Mei, newest first.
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
      <PageHeader id="history-title" title={T.history} help={{ py: "Nǐ hé Mei yǐqián de liáotiān", en: "Your old talks with Mei. Tap one to open it." }} />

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
                <time dateTime={c.updatedAt.toISOString()}>
                  <Bi label={fullDateLabel(c.updatedAt)} reportable={false} />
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
