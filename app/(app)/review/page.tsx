import Link from "next/link";
import { Bi } from "@/components/Bi";
import { ReviewGame } from "@/components/ReviewGame";
import { LIMITS } from "@/lib/config";
import { WatchCard } from "@/components/WelcomeVideo";
import { placeVideo } from "@/lib/welcome-videos";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { chineseFor } from "@/lib/speech-text";
import { T } from "@/lib/ui-text";
import "./review.css";

const select = {
  id: true,
  pinyin: true,
  meaning: true,
  speechText: true,
} as const;

// A phrase a learner typed has only pinyin. The voice also gets the hidden Chinese words, when the app knows them.
const withSpeech = <T extends { pinyin: string; speechText: string | null }>(phrase: T): T => ({ ...phrase, speechText: phrase.speechText ?? chineseFor(phrase.pinyin) });

export default async function ReviewPage() {
  const userId = await requireUserId();
  const now = new Date();
  const [due, all, video] = await Promise.all([
    prisma.phrase.findMany({
      where: { userId, nextReviewAt: { lte: now } },
      orderBy: { nextReviewAt: "asc" },
      take: LIMITS.reviewBatchSize,
      select,
    }),
    // Only the meanings, for the wrong answers of the game.
    prisma.phrase.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: LIMITS.maxPhrasesPerPerson, select: { id: true, meaning: true } }),
    placeVideo(userId, "review"),
  ]);

  /* ── No phrases at all ─────────────────────────────────────────── */
  if (all.length === 0) {
    return (
      <section className="pt-review" aria-labelledby="review-title">
        <div className="pt-review-title-row">
          <h1 id="review-title">
            <Bi label={T.review} align="start" />
          </h1>
        </div>
        {video && <WatchCard video={video} />}
        <div className="card pt-review-empty">
          <Bi label={T.noPhrasesYet} align="start" />
          <Bi
            label={T.addPhrasesFirst}
            align="start"
            className="pair--small"
          />
          <div className="pt-review-actions">
            <Link href="/onboarding" className="button primary">
              <Bi label={T.add} reportable={false} />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  /* ── Nothing due right now ─────────────────────────────────────── */
  if (due.length === 0) {
    return (
      <section className="pt-review" aria-labelledby="review-title">
        <div className="pt-review-title-row">
          <h1 id="review-title">
            <Bi label={T.review} align="start" />
          </h1>
        </div>
        {video && <WatchCard video={video} />}
        <div className="card pt-review-empty">
          <Bi label={T.nothingDue} align="start" />
          <Bi
            label={T.comeBack}
            align="start"
            className="pair--small"
          />
          <div className="pt-review-actions">
            <Link href="/mei" className="button primary">
              <Bi label={T.chatWithMei} reportable={false} />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  /* ── Review game ───────────────────────────────────────────────── */
  return (
    <>
      {video && <div className="pt-review"><WatchCard video={video} /></div>}
      <ReviewGame due={due.map(withSpeech)} all={all} seed={now.getTime()} />
    </>
  );
}
