// The rules of voice messages in private chats. No server code here: the phone and the server both use it.

import { LIMITS } from "@/lib/config";

/** The longest voice message, in seconds. Change it in lib/config.ts. */
export const VOICE_MESSAGE_SECONDS = LIMITS.voiceMessageSeconds;
/** The words when a recording is too long. */
export const VOICE_TOO_LONG = `Voice messages must be under ${VOICE_MESSAGE_SECONDS === 60 ? "1 minute" : `${VOICE_MESSAGE_SECONDS} seconds`}.`;
/** How many voice messages one person can send in a day. */
export const VOICE_MESSAGES_PER_DAY = 50;
// The biggest file: 32,000 bytes for each second, and three seconds more. One minute is about 2 MB. Vercel takes at most 4.5 MB.
export const VOICE_MESSAGE_BYTES = (VOICE_MESSAGE_SECONDS + 3) * 32_000;

// The length is a part of the file name, so no new field in the database is needed.
export const voiceMessagePath = (id: string, seconds: number) => `messages/${id}-${seconds}s.wav`;

export function voiceMessageSeconds(path: string | null): number | undefined {
  const found = path && /-(\d+)s\.wav$/.exec(path);
  return found ? Number(found[1]) : undefined;
}

/** The length of a WAV recording, read from its first 44 bytes. Null when it is not a recording from this app. */
export function wavSeconds(bytes: Uint8Array): number | null {
  if (bytes.length <= 44) return null;
  const word = (from: number) => String.fromCharCode(...bytes.subarray(from, from + 4));
  if (word(0) !== "RIFF" || word(8) !== "WAVE") return null;
  const bytesPerSecond = new DataView(bytes.buffer, bytes.byteOffset, 44).getUint32(28, true);
  // The app records with 32,000 bytes a second. Another number would make the length wrong.
  return bytesPerSecond === 32_000 ? (bytes.length - 44) / bytesPerSecond : null;
}
