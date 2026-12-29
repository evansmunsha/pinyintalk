"use client";

import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { useOnScreen } from "@/lib/useOnScreen";

// How long somebody must wait on a card before it moves, and how much of the video is shown.
const WAIT_MS = 500;
const PREVIEW_SECONDS = 8;

// ---------- Only one preview plays at a time ----------
// "waiting" are the cards a phone shows now, or the one card under the mouse.
type Player = { start: () => void; stop: () => void };
const waiting = new Set<Player>();
let playing: Player | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

// Starts the first waiting card after half a second. Every change starts the wait again, so fast scrolling plays nothing.
function planNext() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    const next = waiting.values().next().value;
    if (playing || !next || document.hidden || !mayMove()) return;
    playing = next;
    next.start();
  }, WAIT_MS);
}
function enter(player: Player) {
  waiting.add(player);
  planNext();
}
function leave(player: Player) {
  waiting.delete(player);
  if (playing === player) {
    playing = null;
    player.stop();
  }
  planNext();
}

// Not when the person saves data, has a slow connection, or asked for less movement.
function mayMove(): boolean {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };
  return !connection?.saveData && !/2g$/.test(connection?.effectiveType ?? "") && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// The small picture of a teaching video: the picture the teacher chose, or else the first moment of the video itself.
// Only the beginning of the video is read, and only when the card is on the screen.
// When nothing can be shown, a grey box with the play mark and the length stays.
// With "play", the first seconds move without sound: under the mouse on a computer, or when the card is on the screen of a phone.
export function VideoPreview({ id, thumb, length, play = false }: { id: string; thumb: string | null; length: string; play?: boolean }) {
  const box = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(false);
  // 0: the chosen picture. 1: the video itself. 2: only the grey box.
  const [step, setStep] = useState(thumb ? 0 : 1);
  useOnScreen(box, () => setNear(true), step === 1 ? id : null);

  const [moving, setMoving] = useState(false);
  const me = useRef<Player | null>(null);
  useEffect(() => {
    const part = box.current;
    if (!play || !part) return;
    const player: Player = { start: () => setMoving(true), stop: () => setMoving(false) };
    me.current = player;
    const cleanUps: Array<() => void> = [];

    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      // The whole card listens, also the title under the picture.
      const card = part.closest("a") ?? part;
      const over = () => enter(player);
      const out = () => leave(player);
      card.addEventListener("pointerenter", over);
      card.addEventListener("pointerleave", out);
      cleanUps.push(() => { card.removeEventListener("pointerenter", over); card.removeEventListener("pointerleave", out); });
    } else if ("IntersectionObserver" in window) {
      const watcher = new IntersectionObserver(([entry]) => (entry.intersectionRatio >= 0.6 ? enter(player) : leave(player)), { threshold: [0, 0.6] });
      watcher.observe(part);
      cleanUps.push(() => watcher.disconnect());
    }
    // Another tab or a locked phone: the preview ends.
    const hidden = () => { if (document.hidden && playing === player) leave(player); };
    document.addEventListener("visibilitychange", hidden);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      cleanUps.forEach((cleanUp) => cleanUp());
      leave(player);
      me.current = null;
    };
  }, [play]);
  // The picture comes back. The preview starts again only after the person leaves the card and comes back.
  const finish = () => { if (me.current) leave(me.current); };

  return (
    <span ref={box} className="video-preview">
      {/* eslint-disable-next-line @next/next/no-img-element -- a private picture, already small */}
      {step === 0 && thumb && <img src={thumb} alt="" loading="lazy" decoding="async" onError={() => setStep(1)} />}
      {step === 1 && near && <video src={`/api/teaching-video/${id}#t=0.5`} preload="metadata" muted playsInline tabIndex={-1} aria-hidden="true" onError={() => setStep(2)} />}
      {moving && <MovingPart id={id} onEnd={finish} />}
      <span className="video-preview-play" aria-hidden="true"><Play size={18} fill="currentColor" /></span>
      <small className="video-preview-length">{length}</small>
    </span>
  );
}

// The moving part, on top of the picture. It is there only while it plays, and it is seen only when the first picture is ready.
// The address is the same as on the page of the video, with the same checks. The browser asks for the file piece by piece.
function MovingPart({ id, onEnd }: { id: string; onEnd: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    element.muted = true;
    element.src = `/api/teaching-video/${id}#t=0,${PREVIEW_SECONDS}`;
    // When a phone does not allow it, for example in battery saving mode, the picture simply stays.
    element.play().catch(() => undefined);
    // Without an address the browser stops loading at once.
    return () => { element.pause(); element.removeAttribute("src"); element.load(); };
  }, [id]);
  return (
    <video ref={video} className="video-preview-moving" data-ready={ready ? "" : undefined} muted playsInline preload="metadata" tabIndex={-1} aria-hidden="true"
      onPlaying={() => setReady(true)} onPause={() => { if (ready) onEnd(); }} onEnded={onEnd} onError={onEnd}
      onTimeUpdate={(event) => { if (event.currentTarget.currentTime >= PREVIEW_SECONDS) onEnd(); }} />
  );
}
