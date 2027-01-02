"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, CircleDot } from "lucide-react";
import { answerQuizAction, shareQuizAction } from "@/app/actions/group-posts";
import { Bi, ErrorBox } from "@/components/Bi";
import { Help } from "@/components/Help";
import { Pinyin } from "@/components/Pinyin";
import { PinyinText } from "@/components/PinyinText";
import { SwitchRow } from "@/components/SwitchRow";
import type { QuizView } from "@/lib/quiz-rules";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { QUIZ, type Label } from "@/lib/ui-text";

// Words the teacher wrote: pinyin on top, English below. They are not labels of the app, so they have no flag of their own.
// A mistake in them is reported through the three dots of the post.
const Words = ({ label }: { label: Label }) => (
  <span className="pair bi-pair">
    <span className="pinyin wrap-break-word font-semibold"><Pinyin text={label.py} reportable={false} /></span>
    <span className="english wrap-break-word font-normal opacity-75"><PinyinText text={label.en} /></span>
  </span>
);

// The answers of a quiz. Before answering they are buttons. After it they show the right answer, the own one, the reason
// and how many people chose each one. The teacher of the group sees that from the start, and can show the quiz on the public page.
// children: what comes after the answer, for example the card of the group.
export function QuizBox({ questionId, quiz, children }: { questionId: string; quiz: QuizView; children?: ReactNode }) {
  const router = useRouter();
  const [answered, setAnswered] = useState<QuizView | null>(null);
  const [error, setError] = useState("");
  const [shared, setShared] = useState<boolean | null>(null);
  const [pending, start] = useTransition();
  // The page brings newer numbers after a refresh. Until then the answer of the server to this tap shows.
  const { options, mine, result, runs } = quiz.result ? quiz : answered ?? quiz;

  function answer(choice: number) {
    setError("");
    start(async () => {
      const done = await orNetworkError(answerQuizAction(questionId, choice));
      if (done.ok) setAnswered(done.quiz);
      else setError(done.error);
    });
  }

  function share(next: boolean) {
    setError("");
    setShared(next);
    start(async () => {
      const done = await orNetworkError(shareQuizAction(questionId, next));
      if (done.ok) {
        showToast({ type: "success", py: "Bǎocún le", en: "Saved" });
        return router.refresh();
      }
      // It was not saved, so the switch goes back.
      setShared(null);
      setError(done.error);
    });
  }

  if (!result) {
    return (
      <div className="quiz-box">
        <Help label={QUIZ.tapOne} />
        {options.map((option, index) => (
          <button key={index} type="button" className="quiz-answer" disabled={pending} onClick={() => answer(index)}><Words label={option} /></button>
        ))}
        <ErrorBox message={error} />
      </div>
    );
  }

  const total = result.counts.reduce((sum, count) => sum + count, 0);
  return (
    <div className="quiz-box">
      {mine !== null && <p role="status"><Bi label={mine === result.correct ? QUIZ.right : QUIZ.notRight} /></p>}
      <ul className="quiz-results">
        {options.map((option, index) => {
          const count = result.counts[index] ?? 0;
          const percent = total ? Math.round((count / total) * 100) : 0;
          return (
            <li key={index} className="quiz-result" data-right={index === result.correct ? "" : undefined}>
              <Words label={option} />
              {index === result.correct && <span className="quiz-mark"><CircleCheck size={18} aria-hidden="true" /><Bi label={QUIZ.rightAnswer} reportable={false} /></span>}
              {index === mine && <span className="quiz-mark"><CircleDot size={18} aria-hidden="true" /><Bi label={QUIZ.yourAnswer} reportable={false} /></span>}
              <span className="quiz-count">
                <span className="quiz-bar" aria-hidden="true"><span style={{ width: `${percent}%` }} /></span>
                <span aria-label={`${count} of ${total} people chose this`}>{count}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <div className="quiz-why">
        <Bi label={QUIZ.why} />
        <Words label={result.explanation} />
      </div>
      <Bi label={QUIZ.people(total)} className="pair--small" />
      {runs && (
        <>
          <Help label={QUIZ.onlyNumbers} />
          <SwitchRow label={QUIZ.share} on={shared ?? quiz.shared} disabled={pending} onChange={share} />
          <Help label={QUIZ.shareHelp} />
        </>
      )}
      <ErrorBox message={error} />
      {children}
    </div>
  );
}
