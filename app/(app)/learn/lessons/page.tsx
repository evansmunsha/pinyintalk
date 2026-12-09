import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Bi } from "@/components/Bi";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { ensureContentSeeded } from "@/lib/seed";
import { PROFILE_LEVELS, T } from "@/lib/ui-text";

export default async function LessonsPage() {
  await requireUserId();
  await ensureContentSeeded();
  const lessons = await prisma.lesson.findMany({
    where: { isActive: true },
    orderBy: { order: "asc" },
  });

  return (
    <section className="pt-lessons-page" aria-labelledby="lessons-title">
      <Link href="/learn" className="pt-lessons-back">
        <ArrowLeft size={16} aria-hidden="true" />
        <Bi label={{ py: "Fǎnhuí xuéxí", en: "Back to Learn" }} />
      </Link>

      <div className="pt-lessons-title-row">
        <h1 id="lessons-title"><Bi label={T.lessons} align="start" /></h1>
      </div>

      <p className="pt-lessons-intro">
        <Bi label={{ py: "Àn zhǔtí xuéxí duǎnyǔ", en: "Learn useful phrases by theme" }} />
      </p>

      {lessons.length > 0 ? (
        <div className="pt-lessons-grid">
          {lessons.map((lesson) => (
            <Link
              key={lesson.id}
              href={`/learn/lessons/${encodeURIComponent(lesson.id)}`}
              className="pt-lesson-card"
            >
              <span className="pt-lesson-level">
                <Bi
                  label={
                    PROFILE_LEVELS[lesson.level] ?? {
                      py: "Shuǐpíng",
                      en: lesson.level,
                    }
                  }
                />
              </span>
              <span className="pt-lesson-title">
                <Bi
                  label={{
                    py: lesson.title,
                    en: lesson.titleEnglish ?? "",
                  }}
                  align="start"
                />
              </span>
              <span className="pt-lesson-description">
                <Bi
                  label={{
                    py: lesson.descriptionPinyin ?? "",
                    en: lesson.description,
                  }}
                  align="start"
                  className="pair--small"
                />
              </span>
              <span className="pt-lesson-action">
                <Bi label={{ py: "Kàn kèchéng", en: "View lesson" }} />
                <ArrowRight size={18} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="card pt-lessons-empty">
          <Bi label={T.noLessons} />
        </div>
      )}
    </section>
  );
}
