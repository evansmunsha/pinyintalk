"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CloudOff, LoaderCircle, Play, Snail } from "lucide-react";
import { Bi } from "@/components/Bi";
import { ANSWER_WORDS, AnswerSheet } from "@/components/AnswerSheet";
import { PinyinText } from "@/components/PinyinText";
import { VoiceProblem } from "@/components/VoiceProblem";
import { FILLER_MEANINGS } from "@/lib/data/starterPhrases";
import { useHoldRefresh } from "@/lib/live";
import { useKeptAnswers } from "@/lib/useKeptAnswers";
import { keepGameWords } from "@/lib/word-game-copy";
import { prepareVoice, useMeiVoice, type Part } from "@/lib/useMeiVoice";
import type { PhraseDTO } from "@/lib/types";
import { REVIEW_WAIT, T, progress, sessionScore } from "@/lib/ui-text";

type ReviewPhrase = Omit<PhraseDTO, "note">;
type Meaning = Pick<PhraseDTO, "id" | "meaning">;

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
function buildOptions(current: Meaning, all: Meaning[], seed: string) {
  const pool = [
    ...new Set([
      ...all.filter((p) => p.id !== current.id).map((p) => p.meaning),
      ...FILLER_MEANINGS,
    ]),
  ].filter((m) => m.toLowerCase() !== current.meaning.toLowerCase());
  return shuffle([current.meaning, ...shuffle(pool, `${seed}a`).slice(0, 3)], `${seed}b`);
}

// What the voice gets: the hidden Chinese text. Only a phrase the app does not know is sent as pinyin.
const partOf = (phrase: ReviewPhrase): Part => ({ text: phrase.speechText ?? phrase.pinyin, lang: "zh", follow: ANSWER_WORDS });

// The review game: hear a phrase and pick its meaning. A wrong answer comes back once.
export function ReviewGame({ due, all, seed }: { due: ReviewPhrase[]; all: Meaning[]; seed: number }) {
  const [queue, setQueue] = useState(due);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [retried, setRetried] = useState<string[]>([]);
  const answers = useKeptAnswers();
  const voice = useMeiVoice();
  const [slow, setSlow] = useState(false);
  // A game that has begun is not drawn again by itself: a new list from the server could end it. See components/LiveUpdates.tsx.
  useHoldRefresh(index > 0 || picked !== null);

  // Keeps the words for the word game, so it works later without internet.
  useEffect(() => { void keepGameWords(); }, []);

  const current = queue[index];
  const options = useMemo(
    () => (current ? buildOptions(current, all, `${seed}-${index}-${current.id}`) : []),
    [current, all, seed, index]
  );

  // This phrase and the next one load quietly, so the sound plays at once after a tap.
  const following = queue[index + 1];
  useEffect(() => { prepareVoice([following, current].filter(Boolean).map(partOf), true); }, [current, following]);

  // Answers that are not saved yet. Near the end it also says what happens when the person leaves.
  const waitLine = answers.waiting && (
    <div className="pt-review-wait" role="status">
      <CloudOff size={20} aria-hidden="true" />
      <div>
        <Bi label={REVIEW_WAIT[answers.waiting]} align="start" />
        {index >= queue.length - 2 && <Bi label={current ? REVIEW_WAIT.leave : REVIEW_WAIT.end} align="start" />}
      </div>
    </div>
  );

  /* ── Session complete ──────────────────────────────────────────── */
  if (!current) {
    return (
      <section className="pt-review" aria-label="Review complete">
        <div className="card pt-review-empty" role="status">
          <Bi label={T.sessionDone} align="start" />
          <Bi label={sessionScore(right, best)} align="start" />
          {waitLine}
          <div className="pt-review-actions">
            <button
              type="button"
              className="button primary"
              onClick={() => location.reload()}
            >
              <Bi label={T.practiseAgain} reportable={false} />
            </button>
            <Link href="/dashboard" className="button">
              <Bi label={T.done} reportable={false} />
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
    answers.keep(current.id, correct);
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
  const part = partOf(current);

  // The next question always starts at the top.
  function next() {
    voice.stop();
    setPicked(null);
    setIndex((i) => i + 1);
    // The round ends: one more try for answers that wait.
    if (index + 1 >= queue.length) void answers.send();
    window.scrollTo(0, 0);
  }

  return (
    <section className="pt-review" aria-labelledby="review-title">
      {/* The name of the page is only read aloud. The screen of a small phone is needed for the question. */}
      <h1 id="review-title" className="sr-only">Review</h1>

      <div className="pt-review-progress">
        <Bi label={progress(index + 1, queue.length, streak)} reportable={false} />
        <progress
          value={index + 1}
          max={queue.length}
          aria-label={`Question ${index + 1} of ${queue.length}`}
        />
      </div>

      {/* Play and speed in one row */}
      <div className="card pt-review-player">
        <button
          type="button"
          className="button primary pt-review-play"
          aria-label="Play phrase"
          aria-busy={voice.loading}
          onClick={() => voice.play([part], slow)}
        >
          {voice.loading ? <LoaderCircle size={20} className="spin" aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}
        </button>
        <Bi label={T.listenPick} />
        <button type="button" className="button" aria-pressed={slow} onClick={() => setSlow(!slow)}>
          <Snail size={16} aria-hidden="true" />
          <Bi label={slow ? T.slow : T.normal} reportable={false} />
        </button>
      </div>
      <VoiceProblem voice={voice} />
      {waitLine}

      <div className="pt-review-options" aria-label="Choose the meaning">
        {options.map((o) => {
          const mark = !picked ? "" : o === current.meaning ? " is-correct" : o === picked ? " is-wrong" : "";
          return (
            <button key={o} type="button" className={`pt-review-option${mark}`} onClick={() => choose(o)} disabled={picked !== null}>
              <PinyinText text={o} />
            </button>
          );
        })}
      </div>

      {picked && (
        <AnswerSheet
          key={index}
          correct={isCorrect}
          answer={{ py: current.pinyin, en: current.meaning }}
          onNext={next}
        />
      )}
    </section>
  );
}
