import { PageHeader } from "@/components/PageHeader";
import { notFound } from "next/navigation";
import { DrillPlayer } from "@/components/DrillPlayer";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import "../drills.css";

export default async function DrillPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUserId();
  const { id } = await params;
  const drill = await prisma.listeningDrill.findUnique({
    where: { id },
    include: { questions: { orderBy: { order: "asc" } } },
  });
  if (!drill) notFound();

  return (
    <article className="pt-drill-page" aria-labelledby="drill-title">
      <PageHeader id="drill-title" back="/learn/drills" title={{ py: drill.title, en: drill.titleEnglish ?? "" }} help={{ py: "Xiān tīng, zài huídá wèntí", en: "Listen first, then answer the questions." }} />

      {/* The interactive player — audio, questions, submit, results.
          All wired to real actions. The correct answers and pinyin
          transcript are only sent back after answers are submitted. */}
      <DrillPlayer
        drillId={drill.id}
        speech={drill.transcript}
        questions={drill.questions.map((q) => ({
          id: q.id,
          text: q.text,
          textPinyin: q.textPinyin ?? "",
          options: q.options,
          optionPinyin: q.optionPinyin,
        }))}
      />
    </article>
  );
}
