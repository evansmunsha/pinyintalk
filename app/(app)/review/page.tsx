import Link from "next/link";
import { Bi } from "@/components/Bi";
import { ReviewGame } from "@/components/ReviewGame";
import { LIMITS } from "@/lib/config";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { T } from "@/lib/ui-text";
import "./review.css";

const select = {
  id: true,
  pinyin: true,
  meaning: true,
  note: true,
  speechText: true,
} as const;

export default async function ReviewPage() {
  const userId = await requireUserId();
  const now = new Date();
  const [due, all] = await Promise.all([
    prisma.phrase.findMany({
      where: { userId, nextReviewAt: { lte: now } },
      orderBy: { nextReviewAt: "asc" },
      take: LIMITS.reviewBatchSize,
      select,
    }),
    prisma.phrase.findMany({ where: { userId }, select }),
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
        <div className="card pt-review-empty">
          <Bi label={T.noPhrasesYet} align="start" />
          <Bi
            label={T.addPhrasesFirst}
            align="start"
            className="pair--small"
          />
          <div className="pt-review-actions">
            <Link href="/onboarding" className="button primary">
              <Bi label={T.add} />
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
        <div className="card pt-review-empty">
          <Bi label={T.nothingDue} align="start" />
          <Bi
            label={T.comeBack}
            align="start"
            className="pair--small"
          />
          <div className="pt-review-actions">
            <Link href="/mei" className="button primary">
              <Bi label={T.chatWithMei} />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  /* ── Review game ───────────────────────────────────────────────── */
  return <ReviewGame due={due} all={all} seed={now.getTime()} />;
}
