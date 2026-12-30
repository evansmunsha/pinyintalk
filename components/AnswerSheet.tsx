"use client";

import { Check, X } from "lucide-react";
import { Bi } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { Pair } from "@/components/pair";
import { T, type Label } from "@/lib/ui-text";

// The result after an answer in Review: a popup in the middle of the screen with the right word and one Next button.
// A tap beside it does nothing, so everybody sees the result. Enter and Escape do the same as Next.
export function AnswerSheet({ correct, answer, onNext }: {
  correct: boolean;
  /** The right answer: pinyin on top, English below. */
  answer: Label;
  onNext: () => void;
}) {
  const Mark = correct ? Check : X;
  return (
    <Dialog centered mustAnswer title={correct ? T.correct : T.notQuite} onClose={onNext}>
      <div className="answer-result">
        <Mark size={56} strokeWidth={3} className={correct ? "answer-mark" : "answer-mark answer-mark--wrong"} aria-hidden="true" />
        <div className="answer-word thin-scroll"><Pair py={answer.py} en={answer.en} align="center" reportable={false} /></div>
        <button type="button" data-focus="" className="button primary" onClick={onNext}><Bi label={T.next} reportable={false} /></button>
      </div>
    </Dialog>
  );
}
