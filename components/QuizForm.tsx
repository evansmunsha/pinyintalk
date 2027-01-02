"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createQuizAction } from "@/app/actions/group-posts";
import { Bi, ErrorBox } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { DialogButtons } from "@/components/DialogButtons";
import { ToneField } from "@/components/FormParts";
import { Help } from "@/components/Help";
import { SwitchRow } from "@/components/SwitchRow";
import { QUIZ_LIMITS } from "@/lib/quiz-rules";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { HELP, QUIZ, type Label } from "@/lib/ui-text";
import { removeBrowserDraft, useBrowserDraft } from "@/lib/useBrowserDraft";

type Draft = { question: Label; options: Label[]; correct: number; explanation: Label; shared: boolean };
const none = (): Label => ({ py: "", en: "" });
const EMPTY: Draft = { question: none(), options: [none(), none()], correct: 0, explanation: none(), shared: false };

// The form for a new quiz: one question, 2 to 4 answers, the right one, and the reason. What is typed stays on this phone until it is sent.
export function QuizForm({ groupId, onClose }: { groupId: string; onClose: () => void }) {
  const router = useRouter();
  const [quiz, setQuiz] = useState<Draft>(EMPTY);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const name = useId();
  const draft = useBrowserDraft<Draft>(`quiz-${groupId}`, quiz, setQuiz);

  const change = (part: Partial<Draft>) => setQuiz((old) => ({ ...old, ...part }));
  const changeOption = (index: number, part: Partial<Label>) => setQuiz((old) => ({ ...old, options: old.options.map((option, place) => (place === index ? { ...option, ...part } : option)) }));

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    start(async () => {
      const result = await orNetworkError(createQuizAction({ groupId, ...quiz }));
      if (!result.ok) return setError(result.error);
      removeBrowserDraft(`quiz-${groupId}`);
      showToast({ type: "success", ...QUIZ.posted });
      onClose();
      router.refresh();
    });
  }

  return (
    <Dialog title={QUIZ.make} onClose={onClose} busy={pending}>
      <form onSubmit={submit}>
        <Help label={QUIZ.makeHelp} />
        {draft.restored && <Help label={HELP.draftBack} />}
        <ToneField label={QUIZ.questionPy} value={quiz.question.py} onChange={(py) => change({ question: { ...quiz.question, py } })} max={QUIZ_LIMITS.question} min={3} rows={2} required />
        <ToneField label={QUIZ.questionEn} value={quiz.question.en} onChange={(en) => change({ question: { ...quiz.question, en } })} max={QUIZ_LIMITS.question} rows={2} required />
        {quiz.options.map((option, index) => (
          <fieldset key={index} className="quiz-form-answer">
            <legend><Bi label={QUIZ.answer(index + 1)} /></legend>
            <ToneField label={QUIZ.py} value={option.py} onChange={(py) => changeOption(index, { py })} max={QUIZ_LIMITS.answer} required />
            <ToneField label={QUIZ.en} value={option.en} onChange={(en) => changeOption(index, { en })} max={QUIZ_LIMITS.answer} required />
            <label className="form-choice">
              <input type="radio" name={name} checked={quiz.correct === index} onChange={() => change({ correct: index })} />
              <Bi label={QUIZ.isRight} />
            </label>
          </fieldset>
        ))}
        {quiz.options.length < QUIZ_LIMITS.answersMax && (
          <button type="button" className="button" onClick={() => change({ options: [...quiz.options, none()] })}><Bi label={QUIZ.addAnswer} reportable={false} /></button>
        )}
        {quiz.options.length > QUIZ_LIMITS.answersMin && (
          <button type="button" className="button" onClick={() => change({ options: quiz.options.slice(0, -1), correct: Math.min(quiz.correct, quiz.options.length - 2) })}><Bi label={QUIZ.removeAnswer} reportable={false} /></button>
        )}
        <ToneField label={QUIZ.whyPy} value={quiz.explanation.py} onChange={(py) => change({ explanation: { ...quiz.explanation, py } })} max={QUIZ_LIMITS.explanation} rows={2} required />
        <ToneField label={QUIZ.whyEn} value={quiz.explanation.en} onChange={(en) => change({ explanation: { ...quiz.explanation, en } })} max={QUIZ_LIMITS.explanation} rows={2} required />
        <SwitchRow label={QUIZ.share} on={quiz.shared} disabled={pending} onChange={(shared) => change({ shared })} />
        <Help label={QUIZ.shareHelp} />
        <ErrorBox message={error} />
        <DialogButtons pending={pending} label={QUIZ.send} onCancel={onClose} />
      </form>
    </Dialog>
  );
}
