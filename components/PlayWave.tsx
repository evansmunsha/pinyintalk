"use client";

import { useEffect, useRef, useState } from "react";
import { BARS, peaksOf, STEADY } from "@/lib/wave";

// The wave of a clip that can be played. The part that was heard is strong, the rest is soft.
// Every place that plays a voice uses it. The styles are under "Voice waves" in app/globals.css.
export function PlayWave({ audio, url, playing, onJump }: {
  /** The player. The wave reads the time from it. */
  audio: HTMLAudioElement | null;
  /** The clip on this phone (a "blob:" address). Null or a normal address: it is not loaded, and the bars are steady. */
  url: string | null;
  playing: boolean;
  /** A tap on the wave gives the place, from 0 to 1. */
  onJump?: (place: number) => void;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const [measured, setMeasured] = useState<{ url: string; peaks: readonly number[] } | null>(null);
  const shown = measured && measured.url === url ? measured.peaks : STEADY;

  useEffect(() => {
    if (!url?.startsWith("blob:")) return;
    let gone = false;
    void peaksOf(url).then((peaks) => { if (!gone) setMeasured({ url, peaks }); });
    return () => { gone = true; };
  }, [url]);

  // Colours the bars while the clip plays, at most 30 times a second, and never while the page is hidden.
  useEffect(() => {
    const bars = box.current?.children;
    if (!bars) return;
    let heard = -1;
    const paint = () => {
      const place = audio && Number.isFinite(audio.duration) && audio.duration > 0 && !audio.ended ? audio.currentTime / audio.duration : 0;
      const now = Math.round(place * BARS);
      if (now === heard) return;
      heard = now;
      for (let i = 0; i < bars.length; i++) bars[i].toggleAttribute("data-heard", i < now);
    };
    paint();
    if (!playing || !audio) return;
    let frame = 0;
    let last = 0;
    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      if (document.hidden || time - last < 33) return;
      last = time;
      paint();
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [audio, playing, url]);

  return (
    <span ref={box} className="wave" aria-hidden="true" data-jump={onJump ? "" : undefined}
      onClick={onJump && ((event) => { const area = event.currentTarget.getBoundingClientRect(); onJump(Math.min(1, Math.max(0, (event.clientX - area.left) / area.width))); })}>
      {shown.map((height, i) => <span key={i} style={{ height: `${Math.round(height * 100)}%` }} />)}
    </span>
  );
}
