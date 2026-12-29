"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import { recordAnswerAction } from "@/app/actions/phrases";
import { Bi } from "@/components/Bi";
import { HintCards } from "@/components/HintCards";
import { Pinyin } from "@/components/Pinyin";
import { PinyinText } from "@/components/PinyinText";
import { FILLER_MEANINGS } from "@/lib/data/starterPhrases";
import { useSpeech } from "@/lib/useSpeech";
import type { PhraseDTO } from "@/lib/types";
import { T, progress, sessionScore } from "@/lib/ui-text";

// Mixes a list. The same seed always gives the same order, on the server and on the phone.
function shuffle<T>(arr: T[], seed: string): T[] {
  let state = 2166136261;
  for (const letter of seed) state = Math.imul(state ^ letter.charCodeAt(0), 16777619);
  const random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// The right meaning and three wrong ones, in a mixed order.
function buildOptions(current: PhraseDTO, all: PhraseDTO[], seed: string) {
  const pool = [
    ...new Set([
      ...all.filter((p) => p.id !== current.id).map((p) => p.meaning),
      ...FILLER_MEANINGS,
    ]),
  ].filter((m) => m.toLowerCase() !== current.meaning.toLowerCase());
  return shuffle([current.meaning, ...shuffle(pool, `${seed}a`).slice(0, 3)], `${seed}b`);
}

// The review game: hear a phrase and pick its meaning. A wrong answer comes back once.
export function ReviewGame({ due, all, seed }: { due: PhraseDTO[]; all: PhraseDTO[]; seed: number }) {
  const [queue, setQueue] = useState(due);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [retried, setRetried] = useState<string[]>([]);
  const { speak, slow, setSlow, noVoice } = useSpeech();

  const current = queue[index];
  const options = useMemo(
    () => (current ? buildOptions(current, all, `${seed}-${index}-${current.id}`) : []),
    [current, all, seed, index]
  );

  /* ── Session complete ──────────────────────────────────────────── */
  if (!current) {
    return (
      <section className="pt-review" aria-label="Review complete">
        <div className="card pt-review-empty" role="status">
          <Bi label={T.sessionDone} align="start" />
          <Bi label={sessionScore(right, best)} align="start" />
          <div className="pt-review-actions">
            <button
              type="button"
              className="button primary"
              onClick={() => location.reload()}
            >
              <Bi label={T.practiseAgain} />
            </button>
            <Link href="/dashboard" className="button">
              <Bi label={T.done} />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  /* ── Answer a question ─────────────────────────────────────────── */
  function choose(option: string) {
    if (picked) return;
    const correct = option === current.meaning;
    setPicked(option);
    recordAnswerAction(current.id, correct);
    if (correct) {
      setRight((r) => r + 1);
      setStreak((s) => {
        setBest((b) => Math.max(b, s + 1));
        return s + 1;
      });
    } else {
      setStreak(0);
      if (!retried.includes(current.id)) {
        setRetried((r) => [...r, current.id]);
        setQueue((q) => [...q, current]);
      }
    }
  }

  const isCorrect = picked === current.meaning;
  const speechText = current.speechText ?? current.pinyin;

  return (
    <section className="pt-review" aria-labelledby="review-title">
      {/* Title */}
      <div className="pt-review-title-row">
        <h1 id="review-title">
          <Bi label={T.review} align="start" />
        </h1>
      </div>

      {/* Progress row */}
      <div className="pt-review-progress">
        <Bi label={progress(index + 1, queue.length, streak)} />
        <progress
          value={index + 1}
          max={queue.length}
          aria-label={`Question ${index + 1} of ${queue.length}`}
        />
      </div>

      {/* Player card */}
      <div className="card pt-review-player">
        <button
          type="button"
          className="pt-review-play"
          aria-label="Play phrase"
          onClick={() => speak(speechText)}
        >
          <Play size={20} aria-hidden="true" />
        </button>
        <div className="pt-review-label">
          <Bi label={T.listenPick} />
        </div>
        <div className="pt-review-speed">
          <button
            type="button"
            className="button"
            onClick={() => setSlow(!slow)}
          >
            <Bi
              label={{
                py: `${T.speed.py}: ${slow ? T.slow.py : T.normal.py}`,
                en: `${T.speed.en}: ${slow ? T.slow.en : T.normal.en}`,
              }}
            />
          </button>
        </div>
        {noVoice && (
          <p className="pt-review-audio" role="status">
            <Bi label={T.noVoice} />
          </p>
        )}
      </div>

      {/* Answer options */}
      <div className="pt-review-options" aria-label="Choose the meaning">
        {options.map((o) => {
          const isRight = o === current.meaning;
          const cls = picked
            ? isRight
              ? " is-correct"
              : o === picked
                ? " is-wrong"
                : ""
            : "";
          return (
            <button
              key={o}
              type="button"
              className={`pt-review-option${cls}`}
              onClick={() => choose(o)}
              disabled={picked !== null}
            >
              <PinyinText text={o} />
            </button>
          );
        })}
      </div>

      {/* Feedback after answering */}
      {picked && (
        <>
          <div
            className={`card pt-review-feedback${isCorrect ? "" : " is-wrong"}`}
            role="status"
          >
            <div className="pt-review-label">
              <Bi label={isCorrect ? T.correct : T.notQuite} align="start" />
            </div>
            <div className="pt-review-divider" />
            <div className="pt-review-label">
              <Pinyin text={current.pinyin} />
            </div>
            <p style={{ margin: "4px 0 0", fontSize: "var(--size-help)", color: "var(--muted)" }}>
              <PinyinText text={current.meaning} />
            </p>
            <HintCards pinyin={current.pinyin} />
            {!isCorrect && !retried.slice(0, -1).includes(current.id) && (
              <p className="pt-review-retry">
                <Bi
                  label={{
                    py: "Zhège duǎnyǔ huì zài chūxiàn yí cì",
                    en: "This phrase will return once more in this session.",
                  }}
                  className="pair--small"
                />
              </p>
            )}
          </div>

          {/* Next button */}
          <div className="pt-review-label" style={{ marginTop: "0.625rem" }}>
            <button
              type="button"
              className="button primary"
              onClick={() => {
                setPicked(null);
                setIndex((i) => i + 1);
              }}
            >
              <Bi label={T.next} />
            </button>
          </div>
        </>
      )}
    </section>
  );
}
