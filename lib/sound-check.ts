import "server-only";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { clipKey } from "@/lib/speech-clips";
import { APP_PHRASES, hasChinese } from "@/lib/speech-text";

export type SoundVerdict = "good" | "wrong" | "new" | null;
/** One phrase on the page "Check the sounds". "speech" is the hidden text for the voice. It is never shown. */
export type SoundRow = { speech: string; pinyin: string; meaning: string; verdict: SoundVerdict; /** When it was made again, or null. */ remadeAt: string | null };

// Every phrase of the app with what the admin heard. ready is false before the database push.
export async function readSounds(): Promise<{ rows: SoundRow[]; ready: boolean; onlyLetters: number }> {
  const [checks, clips] = await Promise.all([
    ifReady(() => prisma.soundCheck.findMany({ select: { key: true, verdict: true, remadeAt: true } }), null),
    prisma.speechClip.findMany({ where: { lang: "zh", status: "ready" }, select: { text: true } }),
  ]);
  const byKey = new Map((checks ?? []).map((check) => [check.key, check] as const));
  return {
    ready: checks !== null,
    // Sounds of words that people typed themselves and the app does not know. The voice got only pinyin letters for them.
    onlyLetters: clips.filter((clip) => !hasChinese(clip.text)).length,
    rows: APP_PHRASES.map((phrase) => {
      const check = byKey.get(clipKey(phrase.speech, "zh"));
      const verdict = check?.verdict;
      return { ...phrase, verdict: verdict === "good" || verdict === "wrong" || verdict === "new" ? verdict : null, remadeAt: check?.remadeAt?.toISOString() ?? null };
    }),
  };
}
