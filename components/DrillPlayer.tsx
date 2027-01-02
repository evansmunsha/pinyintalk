"use client";

import { useRef, useState, useTransition } from "react";
import { LoaderCircle, Play, Snail } from "lucide-react";
import { submitDrillAction, type DrillResult } from "@/app/actions/learn";
import { Bi, ErrorBox } from "@/components/Bi";
import { FollowWords } from "@/components/FollowWords";
import { Pair } from "@/components/pair";
import { PinyinText } from "@/components/PinyinText";
import { VoiceProblem } from "@/components/VoiceProblem";
import { VoiceWave } from "@/components/VoiceWave";
import { prepareVoice, useMeiVoice } from "@/lib/useMeiVoice";
import { useOnScreen } from "@/lib/useOnScreen";
import { T, drillScore } from "@/lib/ui-text";
import { orNetworkError } from "@/lib/safe-action";

type Question = { id: string; text: string; textPinyin: string; options: string[]; optionPinyin: string[] };

// `speech` is hidden Chinese text used only to make the audio. It is never shown.
export function DrillPlayer({
  drillId,
  speech,
  questions,
}: {
  drillId: string;
  speech: string;
  questions: Question[];
}) {
  const voice = useMeiVoice();
  const [answers, setAnswers] = useState<number[]>(() => questions.map(() => -1));
  const [result, setResult] = useState<DrillResult | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const part = [{ text: speech, lang: "zh" as const, follow: "drill" }];
  // The saved sound loads quietly when the buttons are on the screen, so it plays at once after a tap.
  const box = useRef<HTMLDivElement>(null);
  useOnScreen(box, () => prepareVoice(part), speech);
  const waiting = <LoaderCircle size={16} className="spin" aria-hidden="true" />;
  const allAnswered = answers.every((a) => a >= 0);

  function submit() {
    setError("");
    start(async () => {
      const res = await orNetworkError(submitDrillAction({ drillId, answers }));
      if (res.ok) setResult(res.result);
      else setError(res.error);
    });
  }

  return (
    <div className="space-y-5">
      <div ref={box} className="space-y-3 bg-white p-5 text-center shadow-sm" style={{ borderRadius: "8px" }}>
        <VoiceWave voice={voice} />
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => voice.play(part)} aria-busy={voice.loading} className="button primary">{voice.loading ? waiting : <Play size={16} aria-hidden="true" />} <Bi label={T.play} className="inline-flex" reportable={false} /></button>
          <button onClick={() => voice.play(part, true)} className="button"><Snail size={16} aria-hidden="true" /> <Bi label={T.slow} className="inline-flex" reportable={false} /></button>
        </div>
        <VoiceProblem voice={voice} />
      </div>

      {questions.map((q, qi) => (
        <section key={q.id} className="space-y-2 bg-white p-4 shadow-sm" style={{ borderRadius: "8px" }}>
          <p className="text-teal-700"><Bi label={{ py: `${T.question.py} ${qi + 1}`, en: `${T.question.en} ${qi + 1}` }} align="start" /></p>
          <p className="text-section"><Pair py={q.textPinyin} en={q.text} align="start" className="pair--small" /></p>
          {q.options.map((o, oi) => {
            const r = result?.results[qi];
            const chosen = answers[qi] === oi;
            const style = r
              ? oi === r.correctAnswer
                ? "border-green-500 bg-green-50"
                : chosen
                  ? "border-red-400 bg-red-50"
                  : "border-stone-200 opacity-60"
              : chosen
                ? "border-teal-600 bg-teal-50"
                : "border-stone-300 bg-white";
            return (
              <button key={o} disabled={!!result} onClick={() => setAnswers((a) => a.map((x, i) => (i === qi ? oi : x)))}
                className={`min-h-12 w-full border-2 px-4 text-left ${style}`}
                style={{ borderRadius: "8px" }}>
                {q.optionPinyin[oi]
                  ? <Pair py={q.optionPinyin[oi]} en={o} align="start" className="pair--small" reportable={false} />
                  : <PinyinText text={o} />}
              </button>
            );
          })}
        </section>
      ))}

      <ErrorBox message={error} />

      {result ? (
        <div className="space-y-2 bg-teal-50 p-4" style={{ borderRadius: "8px" }}>
          <p className="text-section text-teal-900"><Bi label={drillScore(result.score, result.total)} align="start" /></p>
          <p className="text-help text-teal-800"><Bi label={T.transcript} align="start" /></p>
          <p className="break-words text-help"><FollowWords id="drill"><Pair py={result.transcriptPinyin} en={result.transcriptEnglish} align="start" className="pair--small" words /></FollowWords></p>
        </div>
      ) : (
        <button onClick={submit} disabled={!allAnswered || pending} className="button primary w-full">
          <Bi label={T.submitAnswers} reportable={false} />
        </button>
      )}
    </div>
  );
}
