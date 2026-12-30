"use client";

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
const peaks = new Map<string, Promise<readonly number[]>>();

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

// Measures a local clip. It never fails: a clip that cannot be measured gets steady bars.
export function peaksOf(localUrl: string): Promise<readonly number[]> {
  const known = peaks.get(localUrl);
  if (known) return known;
  const result = (async () => {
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
      return top > 0.001 ? loud.map((value) => Math.max(0.1, value / top)) : STEADY;
    } catch {
      return STEADY;
    }
  })();
  peaks.set(localUrl, result);
  trim(peaks);
  return result;
}
