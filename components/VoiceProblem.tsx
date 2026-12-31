"use client";

import { RotateCw } from "lucide-react";
import { Bi } from "@/components/Bi";
import { SeePlans } from "@/components/SeePlans";
import { PLANS_HINT, withoutHint } from "@/lib/plans";
import type { useMeiVoice } from "@/lib/useMeiVoice";
import { errorLabel, T } from "@/lib/ui-text";

// Shown under a play button when Mei's sound could not load: a short reason and Try again.
// When the admin switched the voice of the phone on, it says that this voice was used.
export function VoiceProblem({ voice, talking = false }: { /** In a talk or in Say it no link about plans ever shows. */ talking?: boolean; voice: Pick<ReturnType<typeof useMeiVoice>, "error" | "fallbackUsed" | "again"> }) {
  if (!voice.error) return null;
  return (
    <div className="voice-problem" role="alert">
      <Bi label={voice.fallbackUsed ? T.voiceFallback : errorLabel(withoutHint(voice.error))} align="start" reportable={false} />
      {!talking && voice.error.endsWith(PLANS_HINT) && <SeePlans />}
      <button type="button" className="button" onClick={voice.again}><RotateCw size={16} aria-hidden="true" /><Bi label={T.tryAgain} reportable={false} /></button>
    </div>
  );
}
