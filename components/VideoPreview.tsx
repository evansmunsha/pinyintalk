"use client";

import { useRef, useState } from "react";
import { Play } from "lucide-react";
import { useOnScreen } from "@/lib/useOnScreen";

// The small picture of a teaching video: the picture the teacher chose, or else the first moment of the video itself.
// Only the beginning of the video is read, and only when the card is on the screen. No sound, and it never plays by itself.
// When nothing can be shown, a grey box with the play mark and the length stays.
export function VideoPreview({ id, thumb, length }: { id: string; thumb: string | null; length: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(false);
  // 0: the chosen picture. 1: the video itself. 2: only the grey box.
  const [step, setStep] = useState(thumb ? 0 : 1);
  useOnScreen(box, () => setNear(true), step === 1 ? id : null);
  return (
    <span ref={box} className="video-preview">
      {/* eslint-disable-next-line @next/next/no-img-element -- a private picture, already small */}
      {step === 0 && thumb && <img src={thumb} alt="" loading="lazy" decoding="async" onError={() => setStep(1)} />}
      {step === 1 && near && <video src={`/api/teaching-video/${id}#t=0.5`} preload="metadata" muted playsInline tabIndex={-1} aria-hidden="true" onError={() => setStep(2)} />}
      <span className="video-preview-play" aria-hidden="true"><Play size={18} fill="currentColor" /></span>
      <small className="video-preview-length">{length}</small>
    </span>
  );
}
