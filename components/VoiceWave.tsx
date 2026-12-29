"use client";

import { PlayWave } from "@/components/PlayWave";
import type { useMeiVoice } from "@/lib/useMeiVoice";

// The wave of Mei's voice, for buttons that play with useMeiVoice (Mei talk, My Story, listening drills).
// When the phone's own voice speaks, there is no file to measure, so the bars are steady.
export function VoiceWave({ voice }: { voice: Pick<ReturnType<typeof useMeiVoice>, "now" | "speaking"> }) {
  return <PlayWave audio={voice.now?.audio ?? null} url={voice.now?.url ?? null} playing={voice.speaking} />;
}
