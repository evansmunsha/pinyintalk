"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Pause, Play, RotateCcw, Snail } from "lucide-react";
import { Bi } from "@/components/Bi";
import { FollowWords } from "@/components/FollowWords";
import { Pair } from "@/components/pair";
import { VoiceProblem } from "@/components/VoiceProblem";
import { VoiceWave } from "@/components/VoiceWave";
import type { StoryLine } from "@/lib/types";
import { prepareVoice, useMeiVoice } from "@/lib/useMeiVoice";
import { T } from "@/lib/ui-text";

// Reads a story aloud line by line and marks the line being read. Tap a line to hear only that line.
export function StoryPlayer({ lines }: { lines: StoryLine[] }) {
  const voice = useMeiVoice();
  const { play, stop } = voice;
  const [current, setCurrent] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  // A new run number stops the old run, so two lines are never read at the same time.
  const run = useRef(0);
  useEffect(() => () => { run.current += 1; stop(); }, [stop]);
  // The first line loads quietly when the story opens.
  const first = lines[0];
  useEffect(() => { if (first) prepareVoice([{ text: first.pinyin, lang: "zh", speechText: first.speech }]); }, [first]);

  async function read(from: number, to: number) {
    const id = ++run.current;
    setPlaying(true);
    for (let index = from; index < to; index++) {
      setCurrent(index);
      const next = lines[index + 1];
      if (next && index + 1 < to) prepareVoice([{ text: next.pinyin, lang: "zh", speechText: next.speech }], true);
      const worked = await play([{ text: lines[index].pinyin, lang: "zh", speechText: lines[index].speech, follow: `story:${index}` }], slow);
      if (id !== run.current) return;
      // A line without sound stops the reading here, so no line is skipped.
      if (!worked) return setPlaying(false);
    }
    setPlaying(false);
    // After the last line, the next play starts from the top.
    if (to === lines.length) setCurrent(null);
  }

  function pause() {
    run.current += 1;
    stop();
    setPlaying(false);
  }

  return (
    <div className="form-stack">
      <ol className="story-lines">
        {lines.map((line, index) => (
          <li key={index}>
            <button type="button" className="story-line" aria-current={current === index ? "true" : undefined} onClick={() => read(index, index + 1)}>
              <FollowWords id={`story:${index}`}><Pair py={line.pinyin} en={line.english} reportable={false} words /></FollowWords>
            </button>
          </li>
        ))}
      </ol>
      <VoiceWave voice={voice} />
      <VoiceProblem voice={voice} />
      <div className="form-actions">
        {playing
          ? <button type="button" className="button primary" onClick={pause} aria-busy={voice.loading}>{voice.loading ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}<Bi label={{ py: "Zàntíng", en: "Pause" }} reportable={false} /></button>
          : <button type="button" className="button primary" onClick={() => read(current ?? 0, lines.length)}><Play size={16} aria-hidden="true" /><Bi label={T.play} reportable={false} /></button>}
        <button type="button" className="app-icon-button app-icon-button--boxed" aria-label="Play from the start" onClick={() => read(0, lines.length)}><RotateCcw size={18} aria-hidden="true" /></button>
        <button type="button" className="button" aria-pressed={slow} onClick={() => { pause(); setSlow(!slow); }}><Snail size={16} aria-hidden="true" /><Bi label={slow ? T.normal : T.slow} reportable={false} /></button>
      </div>
    </div>
  );
}
