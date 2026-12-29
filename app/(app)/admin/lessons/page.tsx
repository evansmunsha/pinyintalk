import Link from "next/link";
import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
import { LessonForm } from "@/components/AdminForms";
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
      <PageHeader back={lesson ? "/admin/lessons" : "/admin"} title={{ py: "Kèchéng", en: "Lessons" }} help={{ py: "Gǎi kèchéng de wénzì, huòzhě yǐncáng", en: "Correct the words of a lesson, or hide it." }} />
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
      {!lesson && lessons.length === 0 && <div className="card form-stack"><Help label={{ py: "Hái méiyǒu kèchéng, xiān dǎkāi kèchéng yèmiàn", en: "No lessons yet. Open the Lessons page once and they are made." }} /><Link href="/learn/lessons" className="button primary"><Bi label={{ py: "Dǎkāi kèchéng", en: "Open Lessons" }} reportable={false} /></Link></div>}
      {lessons.map((item) => (
        <div key={item.id} className="card admin-row">
          <div><Bi label={{ py: item.title, en: item.titleEnglish ?? "" }} reportable={false} />{!item.isActive && <Help label={{ py: "Xuéshēng kàn bu dào", en: "Hidden from learners" }} />}</div>
          <Link href={`/admin/lessons?id=${encodeURIComponent(item.id)}`} className="button"><Bi label={{ py: "Gǎi", en: "Change" }} reportable={false} /></Link>
        </div>
      ))}
    </section>
  );
}
