"use client";

import { useEffect, useRef } from "react";

const LIVE_BARS = 40;

// The moving wave while a person records. Flat and calm when it is quiet, higher when the voice is louder.
// It only listens to the microphone that is recording already. When it cannot, the pulsing dot is enough,
// and the recording goes on. The styles are under "Voice waves" in app/globals.css.
export function LiveWave({ stream }: { stream: MediaStream | null }) {
  const box = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const bars = box.current?.children;
    if (!stream || !bars) return;
    // People who asked their phone for less movement see quiet bars that do not move.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let context: AudioContext | null = null;
    let frame = 0;
    try {
      context = new AudioContext();
      void context.resume().catch(() => undefined);
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      // Not connected to the speaker, so the person does not hear themself.
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      const levels = new Array<number>(LIVE_BARS).fill(0);
      let last = 0;
      const draw = (time: number) => {
        frame = requestAnimationFrame(draw);
        // About 20 pictures a second are enough, and none while the page is hidden.
        if (document.hidden || time - last < 50) return;
        last = time;
        analyser.getByteTimeDomainData(samples);
        let sum = 0;
        for (const value of samples) sum += ((value - 128) / 128) ** 2;
        levels.push(Math.min(1, Math.sqrt(sum / samples.length) * 5));
        levels.shift();
        for (let i = 0; i < bars.length; i++) (bars[i] as HTMLElement).style.transform = `scaleY(${Math.max(0.1, levels[i])})`;
      };
      frame = requestAnimationFrame(draw);
    } catch (error) {
      console.error("[wave] the live wave could not start:", error);
    }
    return () => {
      cancelAnimationFrame(frame);
      void context?.close().catch(() => undefined);
    };
  }, [stream]);

  return (
    <span className="live-wave" aria-hidden="true">
      <span className="live-dot" />
      <span ref={box} className="wave wave--live">{Array.from({ length: LIVE_BARS }, (_, i) => <span key={i} />)}</span>
    </span>
  );
}
