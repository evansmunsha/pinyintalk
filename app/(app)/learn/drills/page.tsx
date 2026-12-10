import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Bi } from "@/components/Bi";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { ensureContentSeeded } from "@/lib/seed";
import { PROFILE_LEVELS, T } from "@/lib/ui-text";
import "./drills.css";

export default async function DrillsPage() {
  await requireUserId();
  await ensureContentSeeded();
  const drills = await prisma.listeningDrill.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, title: true, titleEnglish: true, level: true },
  });

  return (
    <section className="pt-lessons-page" aria-labelledby="drills-title">
      {/* Back link */}
      <Link href="/learn" className="pt-lessons-back">
        <ArrowLeft size={16} aria-hidden="true" />
        <Bi label={{ py: "Fǎnhuí xuéxí", en: "Back to Learn" }} />
      </Link>

      {/* Title */}
      <div className="pt-lessons-title-row">
        <h1 id="drills-title">
          <Bi label={T.drills} align="start" />
        </h1>
      </div>

      {/* Intro */}
      <p className="pt-lessons-intro">
        <Bi label={T.drillsHelp} />
      </p>

      {/* Grid of drill cards */}
      {drills.length > 0 ? (
        <div className="pt-lessons-grid">
          {drills.map((drill) => {
            const level = PROFILE_LEVELS[drill.level] ?? {
              py: "Shuǐpíng",
              en: drill.level,
            };
            return (
              <Link
                key={drill.id}
                href={`/learn/drills/${encodeURIComponent(drill.id)}`}
                className="pt-lesson-card pt-drill-card"
              >
                <span className="pt-lesson-level">
                  <Bi label={level} />
                </span>
                <span className="pt-lesson-title">
                  <Bi
                    label={{ py: drill.title, en: drill.titleEnglish ?? "" }}
                    align="start"
                  />
                </span>
                <span className="pt-lesson-action">
                  <Bi label={{ py: "Kàn liànxí", en: "View drill" }} />
                  <ArrowRight size={18} aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="card pt-lessons-empty">
          <Bi
            label={{
              py: "Zànshí méiyǒu tīnglì liànxí",
              en: "There are no listening drills yet.",
            }}
          />
        </div>
      )}
    </section>
  );
}
