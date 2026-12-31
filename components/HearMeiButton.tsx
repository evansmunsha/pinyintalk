"use client";

import { LoaderCircle, Square, Volume2 } from "lucide-react";
import { Bi } from "@/components/Bi";
import { T } from "@/lib/ui-text";
import type { Part, useMeiVoice } from "@/lib/useMeiVoice";

// "Hear Mei" in Say it and in its History. While she speaks the same button is Stop, and it stops the Chinese and the English.
export function HearMeiButton({ voice, parts, disabled = false, className = "", size = 18, align }: {
  voice: Pick<ReturnType<typeof useMeiVoice>, "play" | "stop" | "speaking" | "loading">;
  parts: Part[];
  disabled?: boolean;
  className?: string;
  size?: number;
  align?: "center";
}) {
  const { speaking, loading } = voice;
  return (
    <button type="button" className={`button ${className}`} disabled={!speaking && (disabled || parts.length === 0)} aria-busy={loading} onClick={() => (speaking ? voice.stop() : void voice.play(parts))}>
      {loading ? <LoaderCircle size={size} className="spin" aria-hidden="true" /> : speaking ? <Square size={size} aria-hidden="true" /> : <Volume2 size={size} aria-hidden="true" />}
      <Bi label={speaking ? T.stop : T.hearMei} align={align} reportable={false} />
    </button>
  );
}
