import Link from "next/link";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { notFound } from "next/navigation";
import { Bi } from "@/components/Bi";
import { LessonVocab } from "@/components/LessonVocab";
import type { Vocab } from "@/lib/data/lessons";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { PROFILE_LEVELS, T } from "@/lib/ui-text";
import "./lesson-detail.css";

export default async function LessonPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUserId();
  const { id } = await params;
  const lesson = await prisma.lesson.findFirst({
    where: { id, isActive: true },
    include: {
      listeningDrills: {
        select: { id: true, title: true, titleEnglish: true },
      },
    },
  });
  if (!lesson) notFound();

  const level = PROFILE_LEVELS[lesson.level] ?? {
    py: "Shuǐpíng",
    en: lesson.level,
  };

  return (
    <article
      className="pt-lesson-page pt-lesson-detail"
      aria-labelledby="lesson-title"
    >
      {/* Back link */}
      <Link href="/learn/lessons" className="pt-lessons-back">
        <ArrowLeft size={16} aria-hidden="true" />
        <Bi label={{ py: "Fǎnhuí kèchéng", en: "Back to lessons" }} />
      </Link>

      {/* Title */}
      <h1 id="lesson-title" className="pt-lesson-detail-title">
        <Bi
          label={{ py: lesson.title, en: lesson.titleEnglish ?? "" }}
          align="start"
        />
      </h1>

      {/* Level badge + description */}
      <div className="pt-detail-summary">
        <span className="pt-lesson-level">
          <Bi label={level} />
        </span>
        <Bi
          label={{
            py: lesson.descriptionPinyin ?? "",
            en: lesson.description,
          }}
          align="start"
          className="pair--small"
        />
      </div>

      {/* What you will learn */}
      {lesson.objectives.length > 0 && (
        <section className="pt-detail-section" aria-labelledby="objectives-title">
          <div className="pt-detail-heading">
            <h2 id="objectives-title">
              <Bi
                label={{ py: "Xuéxí mùbiāo", en: "What you will learn" }}
                align="start"
              />
            </h2>
          </div>
          <ul className="pt-objectives">
            {lesson.objectives.map((objective, index) => (
              <li key={`${lesson.id}-objective-${index}`}>
                <Check size={18} aria-hidden="true" />
                <Bi
                  label={{
                    py: lesson.objectivesPinyin[index] ?? "",
                    en: objective,
                  }}
                  align="start"
                  className="pair--small"
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Vocabulary — play + add-all wired to real actions */}
      <LessonVocab
        lessonId={lesson.id}
        vocabulary={lesson.vocabulary as unknown as Vocab[]}
      />

      {/* Related drills */}
      <section className="pt-detail-section" aria-labelledby="drills-title">
        <div className="pt-detail-heading">
          <h2 id="drills-title">
            <Bi label={T.relatedDrills} align="start" />
          </h2>
        </div>
        {lesson.listeningDrills.length > 0 ? (
          <div className="pt-related-list">
            {lesson.listeningDrills.map((drill) => (
              <Link
                key={drill.id}
                href={`/learn/drills/${encodeURIComponent(drill.id)}`}
                className="pt-related-card"
              >
                {/* span wrapper so the card can flex the text left and arrow right */}
                <span>
                  <Bi
                    label={{
                      py: drill.title,
                      en: drill.titleEnglish ?? "",
                    }}
                    align="start"
                  />
                </span>
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            ))}
          </div>
        ) : (
          <div className="card pt-related-empty">
            <Bi
              label={{
                py: "Zànshí méiyǒu xiāngguān liànxí",
                en: "No related drills yet.",
              }}
            />
          </div>
        )}
      </section>
    </article>
  );
}
