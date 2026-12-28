import Link from "next/link";
import { LessonForm } from "@/components/AdminForms";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { requireAdmin } from "@/lib/admin-log";
import prisma from "@/lib/prisma";
import type { Vocab } from "@/lib/data/lessons";
import "../admin.css";

// Correct the words of a lesson, or hide a lesson from learners.
export default async function AdminLessonsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const { id } = await searchParams;
  const lesson = typeof id === "string" ? await prisma.lesson.findUnique({ where: { id } }) : null;
  const lessons = lesson ? [] : await prisma.lesson.findMany({ orderBy: { order: "asc" }, select: { id: true, title: true, titleEnglish: true, isActive: true } });

  return (
    <section className="stack-page">
      <BackLink href={lesson ? "/admin/lessons" : "/admin"} />
      <h1><Bi label={{ py: "Kèchéng", en: "Lessons" }} /></h1>
      {lesson && (
        <LessonForm
          key={lesson.id}
          initial={{
            id: lesson.id,
            title: lesson.title,
            titleEnglish: lesson.titleEnglish ?? "",
            descriptionPinyin: lesson.descriptionPinyin ?? "",
            description: lesson.description,
            objectives: lesson.objectives.map((en, index) => ({ en, py: lesson.objectivesPinyin[index] ?? "" })),
            // The hidden audio text is not sent to the page.
            vocabulary: (lesson.vocabulary as unknown as Vocab[]).map(({ pinyin, meaning }) => ({ pinyin, meaning })),
            isActive: lesson.isActive,
          }}
        />
      )}
      {!lesson && lessons.length === 0 && <div className="card">No lessons yet. Open the Lessons page once and they are made.</div>}
      {lessons.map((item) => (
        <div key={item.id} className="card admin-row">
          <div><Bi label={{ py: item.title, en: item.titleEnglish ?? "" }} reportable={false} />{!item.isActive && <p className="form-help">Hidden from learners</p>}</div>
          <Link href={`/admin/lessons?id=${encodeURIComponent(item.id)}`} className="button"><Bi label={{ py: "Gǎi", en: "Change" }} reportable={false} /></Link>
        </div>
      ))}
    </section>
  );
}
