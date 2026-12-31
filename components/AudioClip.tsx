"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Pause, Play } from "lucide-react";
import { Bi } from "@/components/Bi";
import { PlayWave } from "@/components/PlayWave";
import { getPlayer, leavePlayer, playSound, stopSound, usePlayer } from "@/lib/player";
import { showToast } from "@/lib/toast";
import { errorLabel, type Label } from "@/lib/ui-text";
import { useOnScreen } from "@/lib/useOnScreen";
import { clipHere, loadQuietly, localClip } from "@/lib/wave";

const clock = (seconds: number) => `${Math.floor(Math.round(seconds) / 60)}:${String(Math.round(seconds) % 60).padStart(2, "0")}`;

// Plays a saved voice recording (it never calls Gemini): a play button, the words, and the wave.
// A small recording loads quietly when it comes into view, so it plays at once. A long one plays straight from the
// internet while it loads. nextSrc plays right after it, for example the English. All clips use the one player of the app.
export function AudioClip({ src, nextSrc, label, pauseLabel, seconds, showDuration = false, reportable = false, waiting = false, follow }: {
  src: string | null;
  nextSrc?: string | null;
  label: Label;
  pauseLabel?: Label;
  /** The length, when the page knows it. A long recording is then not loaded before the tap. */
  seconds?: number;
  showDuration?: boolean;
  reportable?: boolean;
  /** The recording is still being made. The button is already there, with a small spinner. */
  waiting?: boolean;
  /** The name of the <FollowWords> with the words of this recording. Not for nextSrc. */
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

  const url = mine ? player.url : src ? (local?.src === src ? local.url : src.startsWith("blob:") ? src : null) : null;
  const playing = mine && player.playing;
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
    setMeasured(null);
  }, [me, src, nextSrc]);

  async function start(at?: number, goOn = false) {
    if (!src) return;
    const id = ++run.current;
    setBusy(true);
    const player = getPlayer();
    const onStart = () => {
      if (id !== run.current) return;
      setBusy(false);
      if (Number.isFinite(player.duration)) setMeasured((old) => old ?? player.duration);
    };
    player.addEventListener("playing", onStart, { once: true });
    try {
      const clips = [src, nextSrc].filter((clip): clip is string => !!clip);
      for (let i = 0; i < clips.length; i++) {
        // Here already: it starts inside the tap. Not here: a long one plays from the internet, a short one is loaded first.
        const ready = clipHere(clips[i]) ?? (long ? clips[i] : await localClip(clips[i]).catch(() => clips[i]));
        if (id !== run.current) return;
        if (i === 0 && ready !== clips[i]) setLocal({ src: clips[i], url: ready });
        const how = await playSound(me, ready, i === 0 ? { at, goOn, follow } : {});
        if (how === "stopped" || id !== run.current) break;
      }
    } catch (error) {
      if (id === run.current) {
        console.error("[audio] could not play:", error);
        showToast({ type: "error", ...errorLabel("The recording could not be played. Check your internet and try again.") });
      }
    } finally {
      player.removeEventListener("playing", onStart);
      if (id === run.current) setBusy(false);
    }
  }

  function toggle() {
    if (!src || busy) return;
    if (playing) return stopSound(me);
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
      <button type="button" className="clip-button" onClick={toggle} disabled={!src} aria-pressed={playing} aria-busy={busy || waiting}>
        <span className="clip-icon">{busy || waiting ? <LoaderCircle size={18} className="spin" aria-hidden="true" /> : playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}</span>
        <Bi label={playing ? pauseLabel ?? label : label} align="start" reportable={reportable} />
      </button>
      <span className="clip-line">
        <PlayWave audio={mine ? getPlayer() : null} url={url} playing={playing} onJump={src ? jump : undefined} />
        {(showDuration || seconds) && length ? <small className="clip-time">{clock(length)}</small> : null}
      </span>
    </div>
  );
}
