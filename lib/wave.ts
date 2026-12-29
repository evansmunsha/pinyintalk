"use client";

// Everything the voice waves need: the clip as a local file, and its peaks (how loud each small piece is).
// A clip is downloaded one time only. The same file is played and measured, so the wave costs no extra internet.

export const BARS = 48;
/** The wave when nothing is known yet, or when the file cannot be measured. */
export const STEADY: readonly number[] = Array.from({ length: BARS }, (_, i) => 0.3 + 0.12 * Math.sin(i * 0.9));

const MAX_CLIPS = 40;
const clips = new Map<string, Promise<string>>();
const peaks = new Map<string, Promise<readonly number[]>>();

function trim(map: Map<string, unknown>) {
  while (map.size > MAX_CLIPS) map.delete(map.keys().next().value as string);
}

// Gets a saved clip as a local address. A clip that is local already is used as it is.
export function localClip(src: string): Promise<string> {
  if (src.startsWith("blob:")) return Promise.resolve(src);
  const known = clips.get(src);
  if (known) return known;
  const clip = (async () => {
    const response = await fetch(src);
    if (!response.ok) throw new Error(`clip ${response.status}`);
    return URL.createObjectURL(await response.blob());
  })();
  clips.set(src, clip);
  clip.catch(() => clips.delete(src));
  trim(clips);
  return clip;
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
