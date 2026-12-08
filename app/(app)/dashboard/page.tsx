import Link from "next/link";
import { Bi } from "@/components/Bi";
import { ReportMistake } from "@/components/ReportMistake";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { T, dueToday, hello } from "@/lib/ui-text";

export default async function DashboardPage() {
  const userId = await requireUserId();
  const session = await auth();
  const [due, total] = await Promise.all([
    prisma.phrase.count({ where: { userId, nextReviewAt: { lte: new Date() } } }),
    prisma.phrase.count({ where: { userId } }),
  ]);
  const name = session?.user?.name?.split(" ")[0] ?? "friend";
  const greeting = hello(name);

  return (
    <div className="pt-dashboard-page">
      <div className="pt-dashboard-title-row">
        <h1 className="pt-dashboard-title"><Bi label={greeting} align="start" reportable={false} /></h1>
        <ReportMistake exactText={`${greeting.py}\n${greeting.en}`} compact />
      </div>
      {total === 0 ? (
        <section className="card pt-dashboard-summary pt-dashboard-empty">
          <Bi label={T.emptyPhrases} reportable={false} />
          <Link href="/onboarding" className="button primary">
            <Bi label={T.tapAddFirst} reportable={false} />
          </Link>
        </section>
      ) : (
        <section className="card pt-dashboard-summary">
          <div className="pt-dashboard-due">
            <strong>{due}</strong>
            <Bi label={dueToday(due)} reportable={false} />
            <ReportMistake exactText={`${dueToday(due).py}\n${dueToday(due).en}`} compact />
          </div>
          <div className="pt-dashboard-rule" />
          <div className="pt-dashboard-actions">
            <div className="pt-dashboard-action">
              <Link href="/review" className="button primary"><Bi label={T.startReview} reportable={false} /></Link>
              <ReportMistake exactText={`${T.startReview.py}\n${T.startReview.en}`} compact />
            </div>
            <div className="pt-dashboard-action">
              <Link href="/phrases" className="button"><Bi label={T.myPhrases} reportable={false} /></Link>
              <ReportMistake exactText={`${T.myPhrases.py}\n${T.myPhrases.en}`} compact />
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
