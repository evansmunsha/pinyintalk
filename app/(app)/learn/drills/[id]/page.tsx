import Link from "next/link";
import { notFound } from "next/navigation";
import { Bi } from "@/components/Bi";
import { DrillPlayer } from "@/components/DrillPlayer";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { T } from "@/lib/ui-text";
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
      {/* Title row: drill name on the left, back button on the right */}
      <div className="pt-drill-title-row">
        <div className="pt-drill-title">
          <h1 id="drill-title">
            <Bi
              label={{ py: drill.title, en: drill.titleEnglish ?? "" }}
              align="start"
            />
          </h1>
        </div>
        <div className="pt-drill-title">
          <Link href="/learn/drills" className="button pt-drill-back">
            <Bi label={T.drills} />
          </Link>
        </div>
      </div>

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
