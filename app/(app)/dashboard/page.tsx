import Link from "next/link";
import { Bi } from "@/components/Bi";
import { TeacherWelcome } from "@/components/TeacherWelcome";
import { ifReady } from "@/lib/new-tables";
import { mayShowCard } from "@/lib/seen-cards";
import { Pair } from "@/components/pair";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { requireUserId } from "@/lib/session";
import { T, dueToday, hello } from "@/lib/ui-text";
import "./dashboard.css";

async function getPhraseCounts(userId: string) {
  const countPhrases = () =>
    Promise.all([
      prisma.phrase.count({ where: { userId, nextReviewAt: { lte: new Date() } } }),
      prisma.phrase.count({ where: { userId } }),
    ]);

  try {
    return await countPhrases();
  } catch (error) {
    if (
      !(error instanceof Prisma.PrismaClientKnownRequestError) ||
      error.code !== "P1017"
    ) {
      throw error;
    }
    console.warn("[dashboard] Database closed a connection; retrying the read once.");
    await new Promise((resolve) => setTimeout(resolve, 200));
    return countPhrases();
  }
}

// The welcome card for a new teacher, until they close it. Other people cost only one small read.
async function findWelcome(userId: string): Promise<{ canPublish: boolean } | null> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (user?.role !== "teacher" || !(await mayShowCard(userId, "teacher-welcome"))) return null;
  const profile = await ifReady(() => prisma.teacherProfile.findUnique({ where: { userId }, select: { publishedAt: true } }), null);
  return { canPublish: !profile?.publishedAt };
}

export default async function DashboardPage() {
  const userId = await requireUserId();
  const session = await auth();
  const [[due, total], welcome] = await Promise.all([getPhraseCounts(userId), findWelcome(userId)]);
  const name = session?.user?.name?.split(" ")[0] ?? "friend";
  const greeting = hello(name);

  return (
    <section className="pt-dashboard-page" aria-labelledby="home-title">

      {/* Title row — greeting */}
      <div className="pt-dashboard-title-row">
        <h1 id="home-title" className="pt-dashboard-title">
          <Pair py={greeting.py} en={greeting.en} align="start" />
        </h1>
      </div>

      {welcome && <TeacherWelcome {...welcome} />}

      {/* Summary card — empty state */}
      {total === 0 ? (
        <div className="card pt-dashboard-summary pt-dashboard-empty">
          <Bi label={{ py: "Hái méiyǒu duǎnyǔ", en: "You have no phrases yet. Add one to start practising." }} />
          <Link href="/onboarding" className="button primary">
            <Bi label={{ py: "Tiānjiā duǎnyǔ", en: "Add a phrase" }} />
          </Link>
        </div>
      ) : (
        /* Summary card — phrases due */
        <div className="card pt-dashboard-summary">
          <div className="pt-dashboard-due">
            <strong>{due}</strong>
            <Bi label={dueToday(due)} />
          </div>
          <div className="pt-dashboard-rule" />
          <div className="pt-dashboard-actions">
            <div className="pt-dashboard-action">
              <Link href="/review" className="button primary">
                <Bi label={T.startReview} />
              </Link>
            </div>
            <div className="pt-dashboard-action">
              <Link href="/phrases" className="button">
                <Bi label={T.myPhrases} />
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
