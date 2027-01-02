import type { Label } from "@/lib/ui-text";

// The numbers and shapes of a quiz. The form in the browser and the server both use them.
export const QUIZ_LIMITS = { aDay: 5, answersMin: 2, answersMax: 4, question: 200, answer: 80, explanation: 300 } as const;

/** One quiz as one person may see it. The right answer and the numbers are null until this person answered, or when they run the group. */
export type QuizView = {
  options: Label[];
  /** What this person chose, or null. */
  mine: number | null;
  result: { correct: number; explanation: Label; /** How many people chose each answer. Never who. */ counts: number[] } | null;
  /** The teacher of the group, the writer and the admin see the result at once, and do not answer. */
  runs: boolean;
  shared: boolean;
};
