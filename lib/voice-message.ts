// The rules of voice messages in private chats. No server code here: the phone and the server both use it.

/** The longest voice message, in seconds. */
export const VOICE_MESSAGE_SECONDS = 120;
/** How many voice messages one person can send in a day. */
export const VOICE_MESSAGES_PER_DAY = 50;
// Two minutes of sound (16,000 pieces a second, 2 bytes each) and a little more. Vercel takes at most 4.5 MB.
export const VOICE_MESSAGE_BYTES = 4_000_000;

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
