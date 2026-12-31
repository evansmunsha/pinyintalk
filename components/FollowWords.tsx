"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { wordStarts, type SpokenWord, type VoicePlaces } from "@/lib/follow-words";
import { getPlayer, useFollowed } from "@/lib/player";
import { englishLine } from "@/lib/voice-parts";
import { placesOf } from "@/lib/wave";

const TONE = /[\u0300\u0301\u0304\u030c]/;
// After a touch the page does not scroll by itself for this long.
const HANDS_OFF = 2000;

let touched = 0;
let watching = false;
function watchHands() {
  if (watching) return;
  watching = true;
  const now = () => { touched = Date.now(); };
  for (const kind of ["touchstart", "touchmove", "wheel"]) window.addEventListener(kind, now, { passive: true, capture: true });
}

// Brings the word into view, only when it is outside of what the person sees.
function reveal(word: Element) {
  if (Date.now() - touched < HANDS_OFF) return;
  const place = word.getBoundingClientRect();
  let top = 0;
  let bottom = window.innerHeight;
  for (let box = word.parentElement; box; box = box.parentElement) {
    if (!/auto|scroll/.test(getComputedStyle(box).overflowY) || box.scrollHeight <= box.clientHeight) continue;
    const frame = box.getBoundingClientRect();
    top = Math.max(top, frame.top);
    bottom = Math.min(bottom, frame.bottom);
  }
  if (place.top >= top && place.bottom <= bottom) return;
  word.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

// The pointing finger of a teacher: while a sound plays, the word that is read has a soft grey box behind it.
// Put it around the words, and give the same "id" to the sound (Part.follow, or "follow" of AudioClip and PlayButton).
// The words inside carry data-word (how many syllables) and data-stop (a comma or full stop behind it): <Pinyin words>, <Pair words>
// and SayWords write them. It only reads the player: no request, nothing saved. The box is under "Follow along" in app/globals.css.
export function FollowWords({ id, children }: { id: string; children: ReactNode }) {
  const box = useRef<HTMLSpanElement>(null);
  const { url, playing } = useFollowed(id);

  useEffect(() => {
    const area = box.current;
    if (!url || !area) return;
    watchHands();
    const audio = getPlayer();
    let marked: Element | null = null;
    let words: HTMLElement[] = [];
    let starts: number[] | null = null;
    let length = 0;
    // undefined: the sound is still being read.
    let voice: VoicePlaces | null | undefined;
    let frame = 0;
    let last = 0;
    let gone = false;

    const mark = (word: Element | null) => {
      if (word === marked) return;
      marked?.removeAttribute("data-now");
      word?.setAttribute("data-now", "");
      marked = word;
      if (word) reveal(word);
    };
    const plan = () => {
      words = [...area.querySelectorAll<HTMLElement>("[data-word]")];
      length = audio.duration;
      const spoken: SpokenWord[] = words.map((word) => ({ weight: Math.max(1, Number(word.dataset.word) || 1), stop: "stop" in word.dataset }));
      // Mostly another language: then these are not the words that are read.
      const toned = words.filter((word) => TONE.test((word.textContent ?? "").normalize("NFD"))).length;
      starts = toned * 2 >= words.length ? wordStarts(spoken, length, voice ?? null) : null;
    };
    const paint = () => {
      if (audio.ended) return mark(null);
      // The length came later, or React drew the words again.
      if (audio.duration !== length || !words[0]?.isConnected) plan();
      if (!starts) return mark(null);
      const now = audio.currentTime + 0.04;
      mark(now < starts[0] - 0.15 ? null : words[Math.max(0, starts.findLastIndex((start) => start <= now))] ?? null);
    };
    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      if (document.hidden || time - last < 33) return;
      last = time;
      paint();
    };

    plan();
    paint();
    if (playing) frame = requestAnimationFrame(draw);
    void placesOf(url).then((places) => {
      if (gone) return;
      voice = places;
      plan();
    });
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      marked?.removeAttribute("data-now");
    };
  }, [url, playing]);

  return <span ref={box} className="follow">{children}</span>;
}

// The English line under those words. While Mei reads it, the whole line has the same grey box, not word by word.
// "id" is the same name as the one of the Chinese words.
export function FollowLine({ id, children }: { id: string; children: ReactNode }) {
  const line = useRef<HTMLSpanElement>(null);
  const { playing } = useFollowed(englishLine(id));
  useEffect(() => {
    if (!playing || !line.current) return;
    watchHands();
    reveal(line.current);
  }, [playing]);
  return <span ref={line} className="follow-line" data-now={playing ? "" : undefined}>{children}</span>;
}
