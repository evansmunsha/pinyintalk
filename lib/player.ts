"use client";

import { useSyncExternalStore } from "react";
import { holdRefresh } from "@/lib/live";

// The one sound player of the app. Phrases, review, drills, Mei, voice notes and private voice messages all use it,
// so two sounds never play at the same time. A video that starts stops the sound, and the other way round.
// It is one <audio> that is used again and again. An iPhone allows sound only after a tap, and it remembers that for
// this one player. A new player for each sound would lose the start of the sound or stay silent.

export type PlayerState = { who: object | null; url: string | null; playing: boolean; /** The words on the page that this sound reads (components/FollowWords.tsx). */ follow: string | null };

const NOBODY: PlayerState = { who: null, url: null, playing: false, follow: null };
// A very short silent sound for the first tap on the page.
const SILENCE = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==";

let audio: HTMLAudioElement | null = null;
let state = NOBODY;
let unlocked = false;
let finish: ((how: "ended" | "stopped") => void) | null = null;
const listeners = new Set<() => void>();
const PLAYER = {};

function set(next: Partial<PlayerState>) {
  const changed = { ...state, ...next };
  if (changed.who === state.who && changed.url === state.url && changed.playing === state.playing && changed.follow === state.follow) return;
  state = changed;
  // The page does not refresh by itself while a sound plays (components/LiveUpdates.tsx).
  holdRefresh(PLAYER, state.playing);
  listeners.forEach((listener) => listener());
}

function done(how: "ended" | "stopped") {
  const tell = finish;
  finish = null;
  tell?.(how);
}

export function getPlayer(): HTMLAudioElement {
  if (audio) return audio;
  audio = new Audio();
  audio.preload = "auto";
  audio.addEventListener("playing", () => { if (state.who) set({ playing: true }); });
  audio.addEventListener("pause", () => {
    // Late news about the sound before this one, or simply the end of the sound.
    if (!audio?.paused || audio.ended || !state.who) return;
    set({ playing: false });
    done("stopped");
  });
  audio.addEventListener("ended", () => {
    if (!state.who) return;
    set({ playing: false });
    done("ended");
  });
  return audio;
}

// The first tap anywhere on the page wakes the player up. After that a sound may also start a moment after a tap.
function unlock() {
  if (unlocked) return;
  unlocked = true;
  window.removeEventListener("touchend", unlock, true);
  window.removeEventListener("click", unlock, true);
  const player = getPlayer();
  if (state.who) return;
  player.src = SILENCE;
  player.play().catch(() => undefined);
}

function pauseVideos(except?: EventTarget | null) {
  document.querySelectorAll("video").forEach((video) => { if (video !== except && !video.paused && !video.muted) video.pause(); });
}

if (typeof window !== "undefined") {
  window.addEventListener("touchend", unlock, true);
  window.addEventListener("click", unlock, true);
  document.addEventListener("play", (event) => {
    if (event.target instanceof HTMLVideoElement && !event.target.muted) {
      stopSound();
      pauseVideos(event.target);
    }
  }, true);
}

// Plays one file from the start, or goes on where it stopped. The answer comes when it ends, or when something else stops it.
// It throws when the file cannot be played.
export function playSound(who: object, url: string, options: { rate?: number; at?: number; goOn?: boolean; follow?: string } = {}): Promise<"ended" | "stopped"> {
  const player = getPlayer();
  done("stopped");
  pauseVideos();
  const same = state.url === url && state.who !== null;
  if (!same) player.src = url;
  player.defaultPlaybackRate = options.rate ?? 1;
  player.playbackRate = options.rate ?? 1;
  if (options.at !== undefined) {
    const place = options.at;
    if (player.readyState > 0) player.currentTime = place;
    else player.addEventListener("loadedmetadata", () => { if (state.url === url) player.currentTime = place; }, { once: true });
  } else if (same && !options.goOn) player.currentTime = 0;
  set({ who, url, playing: false, follow: options.follow ?? null });
  return new Promise((resolve, reject) => {
    finish = resolve;
    player.play().catch((error: unknown) => {
      if (finish !== resolve) return;
      if (error instanceof DOMException && error.name === "AbortError") return done("stopped");
      finish = null;
      set(NOBODY);
      reject(error);
    });
  });
}

/** Stops the sound. With "who" it only stops the sound of that button, never the sound of another one. */
export function stopSound(who?: object) {
  if (!state.who || (who && state.who !== who)) return;
  audio?.pause();
  set({ playing: false });
  done("stopped");
}

/** Makes the app silent, so a microphone hears only the person: the sound player, the videos and the phone's own voice. */
export function silence() {
  stopSound();
  pauseVideos();
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

/** Takes the grey box away from the words, when a sound stops and will not go on. */
export function stopFollowing(who: object) {
  if (state.who === who) set({ follow: null });
}

/** Forgets the sound of a button that is leaving the page. */
export function leavePlayer(who: object) {
  if (state.who !== who) return;
  stopSound(who);
  set(NOBODY);
}

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

/** The player, but only while it reads the words with this name. */
export const useFollowed = (id: string) => useSyncExternalStore(subscribe, () => (state.follow === id ? state : NOBODY), () => NOBODY);

/** What the player does now, for buttons and waves. */
export const usePlayer = () => useSyncExternalStore(subscribe, () => state, () => NOBODY);
