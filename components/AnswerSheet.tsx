"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Check, X } from "lucide-react";
import { Bi } from "@/components/Bi";
import { Pair } from "@/components/pair";
import { T, type Label } from "@/lib/ui-text";

// The small panel after an answer. It is fixed at the bottom of the screen, about three lines high,
// so nobody has to scroll to see the right answer and the Next button. The styles are under "Answer panel" in app/globals.css.
export function AnswerSheet({ correct, title, answer, play, onNext }: {
  correct: boolean;
  title: Label;
  /** The right answer: pinyin on top, English below. */
  answer: Label;
  /** The play button. */
  play?: ReactNode;
  onNext: () => void;
}) {
  const next = useRef<HTMLButtonElement>(null);
  // So Enter on a computer goes on, and a screen reader reads the panel.
  useEffect(() => { next.current?.focus({ preventScroll: true }); }, []);

  return (
    <section className={`answer-sheet${correct ? "" : " answer-sheet--wrong"}`} aria-label="Your answer">
      <div className="answer-sheet-words" role="status">
        <span className="answer-sheet-result">
          {correct ? <Check size={20} aria-hidden="true" /> : <X size={20} aria-hidden="true" />}
          <Bi label={title} reportable={false} />
        </span>
        <Pair py={answer.py} en={answer.en} reportable={false} />
      </div>
      <div className="answer-sheet-buttons">
        {play}
        <button ref={next} type="button" className="button primary" onClick={onNext}><Bi label={T.next} reportable={false} /></button>
      </div>
    </section>
  );
}
