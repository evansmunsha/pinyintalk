"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Pause, Play } from "lucide-react";
import { Bi } from "@/components/Bi";
import { PlayWave } from "@/components/PlayWave";
import { useHoldRefresh } from "@/lib/live";
import { withoutHint } from "@/lib/plans";
import { getPlayer, leavePlayer, mayPlay, playSound, soundTurn, stopSound, usePlayer } from "@/lib/player";
import { showToast } from "@/lib/toast";
import { errorLabel, type Label } from "@/lib/ui-text";
import { useOnScreen } from "@/lib/useOnScreen";
import { voiceAddress, type Part } from "@/lib/useMeiVoice";
import { PART_GAP } from "@/lib/voice-parts";
import { clipHere, ClipProblem, loadQuietly, localClip } from "@/lib/wave";

/** What plays after the recording: the saved file, or the words when there is no file yet. Then it is made one time and saved. */
export type NextClip = { src: string | null; part: Part };

const nextAddress = ({ src, part }: NextClip) => (src ? localClip(src).catch(() => voiceAddress(part)) : voiceAddress(part));

const clock = (seconds: number) => `${Math.floor(Math.round(seconds) / 60)}:${String(Math.round(seconds) % 60).padStart(2, "0")}`;

// Plays a saved voice recording: a play button, the words, and the wave.
// A small recording loads quietly when it comes into view, so it plays at once. A long one plays straight from the
// internet while it loads. "next" plays right after it: the English after the Chinese of Mei. Only that one can call Gemini,
// when it was never made before. All clips use the one player of the app.
export function AudioClip({ src, next, label, pauseLabel, seconds, showDuration = false, reportable = false, waiting = false, follow }: {
  src: string | null;
  next?: NextClip | null;
  label: Label;
  pauseLabel?: Label;
  /** The length, when the page knows it. A long recording is then not loaded before the tap. */
  seconds?: number;
  showDuration?: boolean;
  reportable?: boolean;
  /** The recording is still being made. The button is already there, with a small spinner. */
  waiting?: boolean;
  /** The name of the <FollowWords> with the words of this recording. "next" has its own name in its part. */
  follow?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [me] = useState<object>(() => ({}));
  const player = usePlayer();
  const mine = player.who === me;
  const [busy, setBusy] = useState(false);
  const [measured, setMeasured] = useState<number | null>(null);
  // The address on this phone, once the recording is here. Then the real wave shows.
  const [local, setLocal] = useState<{ src: string; url: string } | null>(null);
  const run = useRef(0);
  // The quiet moment between the two parts. The button stays on, so a tap stops both.
  const [between, setBetween] = useState(false);
  useHoldRefresh(between);

  const url = mine ? player.url : src ? (local?.src === src ? local.url : src.startsWith("blob:") ? src : null) : null;
  const playing = mine && player.playing;
  const on = playing || between;
  const length = seconds ?? measured;
  const long = (seconds ?? 0) > 30;

  useOnScreen(box, () => {
    if (!src || long) return;
    loadQuietly(src);
  }, src);

  // Another recording came in, or the page closes: stop this one.
  useEffect(() => () => {
    run.current += 1;
    leavePlayer(me);
    setBusy(false);
    setBetween(false);
    setMeasured(null);
  }, [me, src]);

  async function start(at?: number, goOn = false) {
    if (!src) return;
    const id = ++run.current;
    setBusy(true);
    setBetween(false);
    // The newest tap wins: whatever plays now stops, also its second part.
    stopSound();
    let turn = soundTurn();
    const player = getPlayer();
    const onStart = () => {
      if (id !== run.current) return;
      setBusy(false);
      if (Number.isFinite(player.duration)) setMeasured((old) => old ?? player.duration);
    };
    player.addEventListener("playing", onStart, { once: true });
    try {
      // Here already: it starts inside the tap. Not here: a long one plays from the internet, a short one is loaded first.
      const ready = clipHere(src) ?? (long ? src : await localClip(src).catch(() => src));
      if (id !== run.current || !mayPlay(turn)) return;
      if (ready !== src) setLocal({ src, url: ready });
      const first = playSound(me, ready, { at, goOn, follow });
      turn = soundTurn();
      const second = next && nextAddress(next).then((address) => ({ address, problem: null }), (problem: unknown) => ({ address: null, problem }));
      if ((await first) === "stopped" || id !== run.current || !next || !second) return;

      setBetween(true);
      const [{ address, problem }] = await Promise.all([second, new Promise((resolve) => setTimeout(resolve, PART_GAP))]);
      if (id !== run.current || !mayPlay(turn)) return;
      if (address) {
        const english = playSound(me, address, { follow: next.part.follow });
        setBetween(false);
        await english.catch((error: unknown) => console.error("[audio] could not play the English:", error));
      } else if (problem instanceof ClipProblem && problem.status === 429) {
        // The limit of new sounds is reached: the calm line says so. Without English for any other reason it is simply quiet.
        showToast({ type: "error", ...errorLabel(withoutHint(problem.message)) });
      }
    } catch (error) {
      if (id === run.current) {
        console.error("[audio] could not play:", error);
        showToast({ type: "error", ...errorLabel("The recording could not be played. Check your internet and try again.") });
      }
    } finally {
      player.removeEventListener("playing", onStart);
      if (id === run.current) {
        setBusy(false);
        setBetween(false);
      }
    }
  }

  function toggle() {
    if (!src || busy) return;
    if (playing) return stopSound(me);
    if (between) {
      run.current += 1;
      return setBetween(false);
    }
    // After a pause it goes on at the same place. After the end it starts again.
    const audio = getPlayer();
    void start(undefined, mine && !audio.ended && audio.currentTime > 0);
  }

  // A tap on the wave: jump there. The length must be known, otherwise it starts from the beginning.
  function jump(place: number) {
    const total = mine && Number.isFinite(getPlayer().duration) ? getPlayer().duration : length;
    void start(total ? Math.max(0.01, place * total) : undefined);
  }

  return (
    <div className="clip" ref={box}>
      <button type="button" className="clip-button" onClick={toggle} disabled={!src} aria-pressed={on} aria-busy={busy || waiting}>
        <span className="clip-icon">{busy || waiting ? <LoaderCircle size={18} className="spin" aria-hidden="true" /> : on ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}</span>
        <Bi label={on ? pauseLabel ?? label : label} align="start" reportable={reportable} />
      </button>
      <span className="clip-line">
        <PlayWave audio={mine ? getPlayer() : null} url={url} playing={playing} onJump={src ? jump : undefined} />
        {(showDuration || seconds) && length ? <small className="clip-time">{clock(length)}</small> : null}
      </span>
    </div>
  );
}
