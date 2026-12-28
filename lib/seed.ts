import "server-only";
import prisma from "@/lib/prisma";
import { DRILLS, LESSONS } from "@/lib/data/lessons";

// Saves missing lessons and drills, and fills only empty pinyin fields on existing rows.
// Checking takes many small database reads, so each server does it once and remembers.
let seeded: Promise<void> | null = null;

export function ensureContentSeeded(): Promise<void> {
  seeded ??= seedContent().catch((error) => {
    seeded = null;
    throw error;
  });
  return seeded;
}

async function seedContent() {
  const ids = new Map<string, string>();
  for (const l of LESSONS) {
    const existing = await prisma.lesson.findFirst({
      // The admin may correct a title, so the hidden title is used to find the lesson too.
      where: { theme: l.theme, OR: [{ title: l.title }, { titleChinese: l.titleChinese }] },
      select: { id: true, descriptionPinyin: true, objectivesPinyin: true },
    });
    const needsDescriptionPinyin = !existing?.descriptionPinyin?.trim();
    const needsObjectivesPinyin = !!existing && existing.objectivesPinyin.length === 0;
    const lesson = existing
      ? needsDescriptionPinyin || needsObjectivesPinyin
        ? await prisma.lesson.update({
            where: { id: existing.id },
            data: {
              ...(needsDescriptionPinyin ? { descriptionPinyin: l.descriptionPinyin } : {}),
              ...(needsObjectivesPinyin ? { objectivesPinyin: l.objectivesPinyin } : {}),
            },
            select: { id: true },
          })
        : existing
      : await prisma.lesson.create({
          data: {
            title: l.title,
            titleEnglish: l.titleEnglish,
            titleChinese: l.titleChinese,
            theme: l.theme,
            description: l.description,
            descriptionPinyin: l.descriptionPinyin,
            level: l.level,
            objectives: l.objectives,
            objectivesPinyin: l.objectivesPinyin,
            vocabulary: l.vocabulary,
            order: l.order,
            isActive: l.isActive,
          },
          select: { id: true },
        });
    ids.set(l.key, lesson.id);
  }

  for (const d of DRILLS) {
    const existing = await prisma.listeningDrill.findFirst({
      where: { title: d.title, titleEnglish: d.titleEnglish },
      include: { questions: { orderBy: { order: "asc" } } },
    });
    if (existing) {
      if (!existing.transcriptEnglish?.trim()) {
        await prisma.listeningDrill.update({
          where: { id: existing.id },
          data: { transcriptEnglish: d.transcriptEnglish },
        });
      }
      for (const [index, seededQuestion] of d.questions.entries()) {
        const question = existing.questions[index];
        if (!question || question.text !== seededQuestion.text) continue;
        const needsTextPinyin = !question.textPinyin?.trim();
        const needsOptionPinyin = question.optionPinyin.length === 0;
        if (needsTextPinyin || needsOptionPinyin) {
          await prisma.question.update({
            where: { id: question.id },
            data: {
              ...(needsTextPinyin ? { textPinyin: seededQuestion.textPinyin } : {}),
              ...(needsOptionPinyin ? { optionPinyin: seededQuestion.optionsPinyin } : {}),
            },
          });
        }
      }
      continue;
    }

    await prisma.listeningDrill.create({
      data: {
        lessonId: ids.get(d.lessonKey) ?? null,
        title: d.title,
        titleEnglish: d.titleEnglish,
        titleChinese: d.titleChinese,
        transcript: d.transcript,
        transcriptPinyin: d.transcriptPinyin,
        transcriptEnglish: d.transcriptEnglish,
        level: d.level,
        questions: {
          create: d.questions.map((q, i) => ({
            text: q.text,
            textPinyin: q.textPinyin,
            options: q.options,
            optionPinyin: q.optionsPinyin,
            correctAnswer: q.correctAnswer,
            order: i,
          })),
        },
      },
    });
  }
}
