"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { Bi } from "@/components/Bi";
import { PlayWave } from "@/components/PlayWave";
import { showToast } from "@/lib/toast";
import { errorLabel, type Label } from "@/lib/ui-text";
import { localClip } from "@/lib/wave";

// Only one clip plays at a time.
let current: HTMLAudioElement | null = null;

// A very short silent sound. An iPhone lets a player start later only when it was started once inside the tap.
const SILENCE = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==";

const clock = (seconds: number) => `${Math.floor(Math.round(seconds) / 60)}:${String(Math.round(seconds) % 60).padStart(2, "0")}`;

// Plays a saved voice recording (it never calls Gemini): a play button, the words, and the wave.
// The recording is downloaded at the first tap, one time only. nextSrc plays right after it, for example the English.
export function AudioClip({ src, nextSrc, label, pauseLabel, showDuration = false, reportable = false }: {
  src: string | null;
  nextSrc?: string | null;
  label: Label;
  pauseLabel?: Label;
  showDuration?: boolean;
  reportable?: boolean;
}) {
  const [player, setPlayer] = useState<HTMLAudioElement | null>(null);
  // The clip in the player now: its number (first or next) and its local address.
  const [loaded, setLoaded] = useState<{ index: number; url: string; seconds: number | null } | null>(null);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const loadedIndex = useRef<number | null>(null);
  const run = useRef(0);
  const element = useRef<HTMLAudioElement | null>(null);

  // A recording that is still on this phone (before sending) can show its real wave at once.
  const url = loaded?.url ?? (src?.startsWith("blob:") ? src : null);

  const failed = useCallback(() => {
    setBusy(false);
    setPlaying(false);
    showToast({ type: "error", ...errorLabel("The recording could not be played. Check your internet and try again.") });
  }, []);

  // Another recording came in: stop the old one.
  useEffect(() => {
    return () => {
      run.current += 1;
      loadedIndex.current = null;
      element.current?.pause();
      if (current === element.current) current = null;
      setLoaded(null);
      setPlaying(false);
    };
  }, [src, nextSrc]);

  // Loads one clip into the player and starts it. When it ends, the next one follows.
  async function playClip(audio: HTMLAudioElement, index: number, place = 0) {
    const id = ++run.current;
    const source = [src, nextSrc][index];
    if (!source) return;
    setBusy(true);
    try {
      if (loadedIndex.current !== index) {
        // Without the local copy (for example an old browser) the player loads the clip itself. The bars are then steady.
        const local = await localClip(source).catch(() => source);
        if (id !== run.current) return;
        audio.src = local;
        loadedIndex.current = index;
        setLoaded({ index, url: local, seconds: null });
      }
      if (place) audio.currentTime = place;
      if (current && current !== audio) current.pause();
      current = audio;
      await audio.play();
      if (id === run.current) setBusy(false);
    } catch (error) {
      if (id !== run.current) return;
      // A quick tap on pause is not a problem.
      if (error instanceof DOMException && error.name === "AbortError") return setBusy(false);
      loadedIndex.current = null;
      failed();
    }
  }

  // Makes the player inside the tap.
  function getPlayer(): HTMLAudioElement {
    if (element.current) return element.current;
    const audio = new Audio(SILENCE);
    void audio.play().catch(() => undefined);
    element.current = audio;
    setPlayer(audio);
    return audio;
  }

  function wire(audio: HTMLAudioElement) {
    audio.onplay = () => { if (loadedIndex.current !== null) setPlaying(true); };
    audio.onpause = () => setPlaying(false);
    audio.onloadedmetadata = () => { if (loadedIndex.current !== null && Number.isFinite(audio.duration)) setLoaded((old) => old && { ...old, seconds: audio.duration }); };
    audio.onended = () => {
      if (loadedIndex.current === null) return;
      setPlaying(false);
      if (loadedIndex.current === 0 && nextSrc) void playClip(audio, 1);
    };
  }

  function toggle() {
    if (!src || busy) return;
    const audio = getPlayer();
    wire(audio);
    if (loadedIndex.current !== null && !audio.paused) return audio.pause();
    // After the end, or the first time, it starts with the first clip.
    void playClip(audio, loadedIndex.current === null || audio.ended ? 0 : loadedIndex.current);
  }

  // A tap on the wave: jump there when the clip is loaded, otherwise start it.
  function jump(place: number) {
    const audio = element.current;
    if (!audio || loadedIndex.current === null || !Number.isFinite(audio.duration)) return toggle();
    wire(audio);
    void playClip(audio, loadedIndex.current, Math.max(0.01, place * audio.duration));
  }

  return (
    <div className="clip">
      <button type="button" className="clip-button" onClick={toggle} disabled={!src} aria-pressed={playing} aria-busy={busy}>
        <span className="clip-icon">{playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}</span>
        <Bi label={playing ? pauseLabel ?? label : label} align="start" reportable={reportable} />
      </button>
      <span className="clip-line">
        <PlayWave audio={player} url={url} playing={playing} onJump={src ? jump : undefined} />
        {showDuration && loaded?.seconds ? <small className="clip-time">{clock(loaded.seconds)}</small> : null}
      </span>
    </div>
  );
}
