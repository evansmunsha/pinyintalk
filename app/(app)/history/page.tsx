import type { ReactNode } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Bi } from "@/components/Bi";
import { Pinyin } from "@/components/Pinyin";
import { PinyinText } from "@/components/PinyinText";
import { SayItHistory } from "@/components/SayItHistory";
import { ShowMoreButton } from "@/components/ShowMoreButton";
import { TabRow } from "@/components/TabRow";
import { LIMITS } from "@/lib/config";
import { fullDateLabel, timeAgoLabel } from "@/lib/dates";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { readWords, SAY_IT } from "@/lib/say-it";
import { requireUserId } from "@/lib/session";
import { T, turnCount } from "@/lib/ui-text";
import "./history.css";

// The title and the two tabs: talks with Mei, and the sentences from Say it.
function HistoryFrame({ tab, children }: { tab: "talks" | "sayit"; children: ReactNode }) {
  return (
    <section className="pt-history" aria-labelledby="history-title">
      <PageHeader id="history-title" title={T.history} help={tab === "sayit" ? { py: "Nǐ shuō guo de huà", en: "What you said in Say it. Tap one to see every word." } : { py: "Nǐ hé Mei yǐqián de liáotiān", en: "Your old talks with Mei. Tap one to open it." }} />
      <TabRow label="History" active={tab} tabs={[{ key: "talks", label: { py: "Duìhuà", en: "Talks" }, href: "/history" }, { key: "sayit", label: SAY_IT, href: "/history?tab=sayit" }]} />
      {children}
    </section>
  );
}

// The sentences from Say it, newest first. Before the database push the list is empty.
async function SaidList({ userId, show }: { userId: string; show: number }) {
  const [rows, count, checked] = await Promise.all([
    ifReady(() => prisma.sayItEntry.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: show, select: { id: true, language: true, words: true, english: true, createdAt: true } }), []),
    ifReady(() => prisma.sayItEntry.count({ where: { userId } }), 0),
    // The newest field is read alone, so the list still shows before the database push.
    ifReady(() => prisma.$queryRaw<Array<{ id: string }>>`SELECT "id" FROM "SayItEntry" WHERE "userId" = ${userId} AND "checkedAt" IS NOT NULL`, []),
  ]);
  const byMei = new Set(checked.map((row) => row.id));
  if (rows.length === 0) {
    return (
      <div className="card pt-history-list">
        <Bi label={{ py: "Hái méiyǒu bǎocún de huà", en: "Nothing saved yet" }} reportable={false} />
        <Link href="/mei?tab=sayit" className="button primary"><Bi label={SAY_IT} reportable={false} /></Link>
      </div>
    );
  }
  return (
    <>
      {count >= LIMITS.sayItEntries && <div className="app-quote"><Bi label={{ py: "Lìshǐ mǎn le. Shānchú yìxiē, jiù kěyǐ zài bǎocún", en: `History is full: ${LIMITS.sayItEntries} sentences. Delete some to save new ones.` }} reportable={false} /></div>}
      <SayItHistory entries={rows.map((row) => ({ id: row.id, language: row.language === "en" ? "en" : "zh", words: readWords(row.words), english: row.english, time: timeAgoLabel(row.createdAt), checked: byMei.has(row.id) }))} />
      {count > rows.length && <ShowMoreButton href={`/history?tab=sayit&show=${show + LIMITS.sayItPerPage}`} />}
    </>
  );
}

// The list of saved conversations with Mei, newest first, and beside it the tab "Say it".
export default async function HistoryPage({ searchParams }: { searchParams: Promise<{ tab?: string; show?: string }> }) {
  const userId = await requireUserId();
  const { tab, show } = await searchParams;
  if (tab === "sayit") {
    const wanted = Math.min(Math.max(Number(show) || LIMITS.sayItPerPage, LIMITS.sayItPerPage), LIMITS.sayItEntries);
    return <HistoryFrame tab="sayit"><SaidList userId={userId} show={Math.floor(wanted)} /></HistoryFrame>;
  }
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
    <HistoryFrame tab="talks">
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
    </HistoryFrame>
  );
}
