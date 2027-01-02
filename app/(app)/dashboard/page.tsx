import Link from "next/link";
import { Bi } from "@/components/Bi";
import { TeacherWelcome } from "@/components/TeacherWelcome";
import { findTeacherWelcome } from "@/lib/teacher-welcome";
import { WatchCard } from "@/components/WelcomeVideo";
import { placeVideo } from "@/lib/welcome-videos";
import { PlanReminder } from "@/components/Plans";
import { mayRemind } from "@/lib/subscriptions";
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

export default async function DashboardPage() {
  const userId = await requireUserId();
  const session = await auth();
  const [[due, total], welcome, startHere, remind] = await Promise.all([getPhraseCounts(userId), findTeacherWelcome(userId), placeVideo(userId, "starthere"), mayRemind(userId).catch(() => false)]);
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

      {/* Only when the admin switched a video on for this place. Nothing plays by itself. */}
      {startHere && <WatchCard video={startHere} label={{ py: "Cóng zhèlǐ kāishǐ", en: "Start here" }} />}

      {welcome && <TeacherWelcome {...welcome} />}

      {/* Summary card — empty state */}
      {total === 0 ? (
        <div className="card pt-dashboard-summary pt-dashboard-empty">
          <Bi label={{ py: "Hái méiyǒu duǎnyǔ", en: "You have no phrases yet. Add one to start practising." }} />
          <Link href="/onboarding" className="button primary">
            <Bi label={{ py: "Tiānjiā duǎnyǔ", en: "Add a phrase" }} reportable={false} />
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
                <Bi label={T.startReview} reportable={false} />
              </Link>
            </div>
            <div className="pt-dashboard-action">
              <Link href="/phrases" className="button">
                <Bi label={T.myPhrases} reportable={false} />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Never while plans are off, and never for somebody who pays. */}
      {remind && <div className="mt-4"><PlanReminder /></div>}
    </section>
  );
}
