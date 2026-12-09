import Link from "next/link";
import { Bi } from "@/components/Bi";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { requireUserId } from "@/lib/session";
import { T, dueToday, hello } from "@/lib/ui-text";

async function getPhraseCounts(userId: string) {
  const countPhrases = () => Promise.all([
    prisma.phrase.count({ where: { userId, nextReviewAt: { lte: new Date() } } }),
    prisma.phrase.count({ where: { userId } }),
  ]);

  try {
    return await countPhrases();
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P1017") {
      throw error;
    }

    console.warn("[dashboard] Database closed a connection; retrying the read once.");
    await new Promise((resolve) => setTimeout(resolve, 200));
    return countPhrases();
  }
}

export default async function DashboardPage() {
  const userId = await requireUserId();
  const session = await auth();
  const [due, total] = await getPhraseCounts(userId);
  const name = session?.user?.name?.split(" ")[0] ?? "friend";
  const greeting = hello(name);

  return (
    <div className="pt-dashboard-page">
      <div className="pt-dashboard-title-row">
        <h1 className="pt-dashboard-title"><Bi label={greeting} align="start" /></h1>
      </div>
      {total === 0 ? (
        <section className="card pt-dashboard-summary pt-dashboard-empty">
          <Bi label={{ py: "Hái méiyǒu duǎnyǔ", en: "You have no phrases yet" }} />
          <p className="text-sm text-[var(--pt-muted)]">Add a phrase to begin practising.</p>
          <Link href="/onboarding" className="button primary">
            <Bi label={{ py: "Tiānjiā duǎnyǔ", en: "Add a phrase" }} />
          </Link>
        </section>
      ) : (
        <section className="card pt-dashboard-summary">
          <div className="pt-dashboard-due">
            <strong>{due}</strong>
            <Bi label={dueToday(due)} />
          </div>
          <div className="pt-dashboard-rule" />
          <div className="pt-dashboard-actions">
            <div className="pt-dashboard-action">
              <Link href="/review" className="button primary"><Bi label={T.startReview} /></Link>
            </div>
            <div className="pt-dashboard-action">
              <Link href="/phrases" className="button"><Bi label={T.myPhrases} /></Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
