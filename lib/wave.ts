"use client";

import type { VoicePlaces } from "@/lib/follow-words";

// Everything the voice waves need: the clip as a local file, and its peaks (how loud each small piece is).
// A clip is downloaded one time only. The same file is played and measured, so the wave costs no extra internet.

export const BARS = 48;
/** The wave when nothing is known yet, or when the file cannot be measured. */
export const STEADY: readonly number[] = Array.from({ length: BARS }, (_, i) => 0.3 + 0.12 * Math.sin(i * 0.9));

const MAX_CLIPS = 60;
// Bigger files than this are never loaded before a tap. They play straight from the internet instead.
const QUIET_LIMIT = 1_000_000;
const clips = new Map<string, Promise<string>>();
// The clips that are completely on this phone now. They can start in the same moment as the tap.
const here = new Map<string, string>();

export class ClipProblem extends Error {
  /** status is the answer of the server, or 0 when the file came but is not a sound. "file" is its size and first letters. */
  constructor(message: string, readonly status: number, readonly file = "") { super(message); }
}

// Makes a local address of a sound file. It looks at the first letters, so a page, an error or a broken file is never played.
export async function soundAddress(response: Response): Promise<string> {
  const blob = await response.blob();
  const start = String.fromCharCode(...new Uint8Array(await blob.slice(0, 4).arrayBuffer()));
  if (blob.size <= 44 || start !== "RIFF") throw new ClipProblem("The sound could not load", 0, `${blob.size} bytes, starts with ${start.replace(/[^ -~]/g, "?")}`);
  return URL.createObjectURL(blob);
}

/** The local address when this clip is on the phone already. */
export const clipHere = (src: string): string | null => (src.startsWith("blob:") ? src : here.get(src) ?? null);

function trim(map: Map<string, unknown>) {
  while (map.size > MAX_CLIPS) map.delete(map.keys().next().value as string);
}

// Gets a saved clip as a local address. A clip that is local already is used as it is.
export function localClip(src: string, init?: RequestInit, limit = Infinity): Promise<string> {
  if (src.startsWith("blob:")) return Promise.resolve(src);
  const known = clips.get(src);
  if (known) return known;
  const clip = (async () => {
    const response = await fetch(src, init);
    if (response.status !== 200) {
      const body = await response.json().catch(() => ({}));
      throw new ClipProblem([body.error ?? "Voice failed", body.detail].filter(Boolean).join(" — "), response.status);
    }
    if (Number(response.headers.get("content-length") ?? 0) > limit) {
      void response.body?.cancel();
      throw new ClipProblem("too big", 0);
    }
    return src.startsWith("/api/voice/clip") ? soundAddress(response) : URL.createObjectURL(await response.blob());
  })();
  clips.set(src, clip);
  // Runs before anybody who waits for the clip goes on. Not when the clip was forgotten in the meantime.
  clip.then(
    (url) => { if (clips.get(src) === clip) here.set(src, url); },
    () => { if (clips.get(src) === clip) clips.delete(src); },
  );
  while (clips.size > MAX_CLIPS) {
    // Forget the oldest one. The page may still play it, so its memory is given back a little later.
    const [oldSrc, old] = clips.entries().next().value!;
    clips.delete(oldSrc);
    here.delete(oldSrc);
    old.then((url) => setTimeout(() => URL.revokeObjectURL(url), 120_000), () => undefined);
  }
  return clip;
}

/** Forgets one clip, for example after the admin made it again. */
export function forgetClip(src: string) {
  clips.delete(src);
  here.delete(src);
}

// ---------- Loading quietly, before the tap ----------
// One clip after the other, so it never slows the page. Not at all when the person saves data or has very slow internet.

const waiting: { src: string; init?: RequestInit }[] = [];
let loading = false;

function mayLoadQuietly() {
  const line = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return navigator.onLine !== false && !line?.saveData && !/2g/.test(line?.effectiveType ?? "");
}

export function loadQuietly(src: string, init?: RequestInit) {
  if (src.startsWith("blob:") || clips.has(src) || waiting.some((next) => next.src === src) || !mayLoadQuietly()) return;
  waiting.push({ src, init });
  if (waiting.length > 12) waiting.shift();
  void work();
}

async function work() {
  if (loading) return;
  loading = true;
  for (let next = waiting.pop(); next; next = waiting.pop()) await localClip(next.src, next.init, QUIET_LIMIT).catch(() => undefined);
  loading = false;
}

// ---------- Reading the sound ----------

type Measured = { peaks: readonly number[]; places: VoicePlaces | null };
const NOTHING: Measured = { peaks: STEADY, places: null };
const measured = new Map<string, Promise<Measured>>();
const breathe = () => new Promise((resolve) => setTimeout(resolve));

// Quieter than this part of the voice is a pause, when it is at least this long.
const QUIET = 0.07;
const PAUSE_SECONDS = 0.22;

// Finds where the voice starts and ends, and the pauses inside it. Small steps, so a slow phone never stands still.
async function findPlaces(samples: Float32Array, rate: number): Promise<VoicePlaces | null> {
  const size = Math.floor(rate / 100);
  const loud: number[] = [];
  for (let start = 0; start < samples.length; start += size) {
    let most = 0;
    for (let i = start; i < start + size && i < samples.length; i += 4) most = Math.max(most, Math.abs(samples[i]));
    loud.push(most);
    if (loud.length % 1500 === 0) await breathe();
  }
  // Not the very loudest moment: one knock on the microphone should not make the whole voice "quiet".
  const limit = ([...loud].sort((a, b) => a - b).at(Math.floor(loud.length * 0.95)) ?? 0) * QUIET;
  const first = loud.findIndex((value) => value > limit);
  const last = loud.findLastIndex((value) => value > limit);
  if (limit <= 0 || first < 0) return null;
  const gaps: VoicePlaces["gaps"] = [];
  for (let i = first; i <= last; i++) {
    if (loud[i] > limit) continue;
    let end = i;
    while (loud[end] <= limit) end += 1;
    if ((end - i) / 100 >= PAUSE_SECONDS) gaps.push({ from: i / 100, to: end / 100 });
    i = end;
  }
  return { from: first / 100, to: (last + 1) / 100, gaps };
}

// Reads a local clip one time, for the wave and for the grey box. It never fails: a clip that cannot be read gives steady bars.
function measure(localUrl: string): Promise<Measured> {
  const known = measured.get(localUrl);
  if (known) return known;
  const result = (async (): Promise<Measured> => {
    try {
      const bytes = await (await fetch(localUrl)).arrayBuffer();
      // This kind of audio context only calculates. It makes no sound and needs no permission.
      const audio = await new OfflineAudioContext(1, 1, 22_050).decodeAudioData(bytes);
      const samples = audio.getChannelData(0);
      const size = Math.max(1, Math.floor(samples.length / BARS));
      const step = Math.max(1, Math.floor(size / 200));
      const loud = Array.from({ length: BARS }, (_, bar) => {
        let most = 0;
        for (let i = bar * size; i < (bar + 1) * size && i < samples.length; i += step) most = Math.max(most, Math.abs(samples[i]));
        return most;
      });
      const top = Math.max(...loud);
      if (top <= 0.001) return NOTHING;
      return { peaks: loud.map((value) => Math.max(0.1, value / top)), places: await findPlaces(samples, audio.sampleRate) };
    } catch {
      return NOTHING;
    }
  })();
  measured.set(localUrl, result);
  trim(measured);
  return result;
}

/** How loud each small piece of a local clip is, for the wave. */
export const peaksOf = (localUrl: string): Promise<readonly number[]> => measure(localUrl).then((sound) => sound.peaks);

/** The start, the end and the pauses of the voice. Null when the sound is not on this phone or cannot be read. */
export const placesOf = (url: string): Promise<VoicePlaces | null> => (url.startsWith("blob:") ? measure(url).then((sound) => sound.places) : Promise.resolve(null));
