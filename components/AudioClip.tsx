"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { Bi } from "@/components/Bi";
import { PROFILE, type Label } from "@/lib/ui-text";

// Only one clip plays at a time.
let current: HTMLAudioElement | null = null;

// Plays a saved audio file (never calls Gemini) with a progress bar.
export function AudioClip({
  src,
  nextSrc,
  label,
  pauseLabel,
  showDuration = false,
  compact = false,
  dark = false,
  reportable = false,
}: {
  src: string | null;
  nextSrc?: string | null;
  label: Label;
  pauseLabel?: Label;
  showDuration?: boolean;
  compact?: boolean;
  dark?: boolean;
  reportable?: boolean;
}) {
  const el = useRef<HTMLAudioElement | null>(null);
  const sources = useRef<string[]>([src, nextSrc].filter((source): source is string => !!source));
  const sourceIndex = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [durationInfo, setDurationInfo] = useState<{ src: string; seconds: number } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    sources.current = [src, nextSrc].filter((source): source is string => !!source);
    sourceIndex.current = 0;
    if (el.current) {
      el.current.pause();
      if (src) el.current.src = src;
      else el.current.removeAttribute("src");
    }
  }, [src, nextSrc]);

  useEffect(() => {
    return () => {
      el.current?.pause();
      if (current === el.current) current = null;
    };
  }, []);

  function toggle() {
    if (!src) return;
    if (!el.current) {
      const audio = new Audio(src);
      audio.preload = "auto";
      audio.onplay = () => setPlaying(true);
      audio.onpause = () => setPlaying(false);
      audio.onended = () => {
        const nextIndex = sourceIndex.current + 1;
        if (nextIndex < sources.current.length) {
          sourceIndex.current = nextIndex;
          setProgress(0);
          audio.src = sources.current[nextIndex];
          audio.play().catch(() => setFailed(true));
        } else {
          sourceIndex.current = 0;
          setPlaying(false);
          setProgress(0);
        }
      };
      audio.onloadedmetadata = () => {
        const activeSource = sources.current[sourceIndex.current];
        if (activeSource && Number.isFinite(audio.duration)) {
          setDurationInfo({ src: activeSource, seconds: audio.duration });
        }
      };
      audio.ontimeupdate = () => setProgress(audio.duration ? audio.currentTime / audio.duration : 0);
      audio.onerror = () => setFailed(true);
      el.current = audio;
    }
    if (el.current.paused) {
      if (current && current !== el.current) current.pause();
      current = el.current;
      if (el.current.ended) {
        sourceIndex.current = 0;
        el.current.src = sources.current[0];
      }
      el.current.play().catch(() => setFailed(true));
    } else {
      el.current.pause();
    }
  }

  const base = dark ? "border-white/40 bg-white/15 text-white" : "border-stone-300 bg-white text-stone-800";
  const track = dark ? "bg-white/30" : "bg-stone-200";
  const bar = dark ? "bg-white" : "bg-teal-600";
  const duration = durationInfo?.src === src ? durationInfo.seconds : null;

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={!src || failed}
      aria-pressed={playing}
      className={`flex min-h-11 w-full ${compact ? "profile-audio-compact" : "flex-col justify-center gap-1 border px-3 py-1.5"} text-left disabled:opacity-50 ${base}`}
      style={compact ? undefined : { borderRadius: "8px" }}
    >
      <span className={`flex items-center gap-2 ${compact ? "profile-audio-controls" : ""}`}>
        {playing ? <Pause size={16} className="shrink-0" aria-hidden="true" /> : <Play size={16} className="shrink-0" aria-hidden="true" />}
        <Bi label={playing ? pauseLabel ?? label : label} align="start" reportable={reportable} />
        {showDuration && duration !== null && !compact && (
          <span className="ml-auto text-xs opacity-75" aria-label={`${PROFILE.duration.py} — ${PROFILE.duration.en} ${formatDuration(duration)}`}>
            <Bi
              label={{
                py: `${PROFILE.duration.py} ${numberInPinyin(Math.floor(Math.round(duration) / 60))} fēnzhōng ${numberInPinyin(Math.round(duration) % 60)} miǎo`,
                en: `${PROFILE.duration.en} ${formatDuration(duration)}`,
              }}
              align="end"
              reportable={reportable}
            />
          </span>
        )}
      </span>
      <span className={`block h-1.5 w-full overflow-hidden rounded-full ${compact ? "profile-audio-track" : ""} ${track}`} aria-hidden>
        <span className={`block h-full rounded-full ${bar}`} style={{ width: `${Math.round(progress * 100)}%` }} />
      </span>
      {showDuration && duration !== null && compact && (
        <span className="profile-audio-duration text-xs opacity-75" aria-label={`${PROFILE.duration.py} — ${PROFILE.duration.en} ${formatDuration(duration)}`}>
          <Bi
            label={{
              py: `${PROFILE.duration.py} ${numberInPinyin(Math.floor(Math.round(duration) / 60))} fēnzhōng ${numberInPinyin(Math.round(duration) % 60)} miǎo`,
              en: `${PROFILE.duration.en} ${formatDuration(duration)}`,
            }}
            align="end"
            reportable={reportable}
          />
        </span>
      )}
    </button>
  );
}

function formatDuration(seconds: number): string {
  const totalSeconds = Math.round(seconds);
  const minutes = Math.floor(totalSeconds / 60);
  return `${minutes}:${String(totalSeconds % 60).padStart(2, "0")}`;
}

function numberInPinyin(value: number): string {
  const digits = ["líng", "yī", "èr", "sān", "sì", "wǔ", "liù", "qī", "bā", "jiǔ"];
  if (value < 10) return digits[value];
  if (value < 20) return value === 10 ? "shí" : `shí ${digits[value - 10]}`;
  const tens = ["", "", "èr", "sān", "sì", "wǔ", "liù", "qī", "bā", "jiǔ"];
  const remainder = value % 10;
  return remainder ? `${tens[Math.floor(value / 10)]} shí ${digits[remainder]}` : `${tens[Math.floor(value / 10)]} shí`;
}
