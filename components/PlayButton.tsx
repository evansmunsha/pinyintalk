"use client";

import { Play } from "lucide-react";
import { useMeiVoice } from "@/lib/useMeiVoice";
import type { ReactNode } from "react";

// Plays with Mei's Gemini voice (cached after the first play); falls back to the phone's Mandarin voice.
export function PlayButton({
  text,
  label = "Play",
  className = "",
  children = <Play size={16} aria-hidden="true" />,
}: {
  text: string;
  label?: string;
  className?: string;
  children?: ReactNode;
}) {
  const { play, speaking } = useMeiVoice();
  return (
    <button
      type="button"
      onClick={() => play([{ text, lang: "zh" }])}
      aria-label={label}
      className={`flex h-11 min-w-11 items-center justify-center rounded-lg px-3 text-white active:bg-teal-700 ${speaking ? "animate-pulse bg-teal-500" : "bg-teal-600"} ${className}`}
    >
      {children}
    </button>
  );
}
