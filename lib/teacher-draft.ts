import "server-only";
import { z } from "zod";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { readLanguages, type TeacherFormValues } from "@/lib/teacher-options";

// The draft of the teacher form: what a person typed before they sent it. One for each person, in the table TeacherDraft.

// A draft may be unfinished, so only the size is checked here. The real rules are checked when the form is sent.
const short = z.string().max(300);
export const draftAnswersSchema = z.object({
  displayName: short, country: short, livingIn: short,
  languages: z.array(z.object({ name: short, level: short })).max(8),
  nativeMandarin: z.boolean(),
  bio: z.string().max(2000),
  yearsTeaching: z.string().max(5),
  topics: z.array(short).max(30),
  levelsTaught: z.array(short).max(10),
  lessonUrl: short,
  agreed: z.boolean(),
});
export type DraftAnswers = z.infer<typeof draftAnswersSchema>;

export type TeacherDraftState = {
  /** False before the database push. The form then works without drafts. */
  ready: boolean;
  draft: { answers: DraftAnswers; videoPath: string | null; savedAt: Date } | null;
};

// Reads the draft of one person. A draft that cannot be read any more counts as no draft.
export async function readTeacherDraft(userId: string): Promise<TeacherDraftState> {
  const row = await ifReady(() => prisma.teacherDraft.findUnique({ where: { userId } }), undefined);
  if (row === undefined) return { ready: false, draft: null };
  const answers = draftAnswersSchema.safeParse(row?.answers);
  return { ready: true, draft: row && answers.success ? { answers: answers.data, videoPath: row.videoPath, savedAt: row.updatedAt } : null };
}

// Puts the draft into the form values.
export function draftToForm(answers: DraftAnswers): Omit<TeacherFormValues, "videoPath"> {
  return { ...answers, languages: readLanguages(answers.languages), yearsTeaching: Number.parseInt(answers.yearsTeaching, 10) || 0 };
}
