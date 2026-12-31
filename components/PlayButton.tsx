"use client";

import { LoaderCircle, Play, RotateCw } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { showToast } from "@/lib/toast";
import { errorLabel } from "@/lib/ui-text";
import { prepareVoice, useMeiVoice } from "@/lib/useMeiVoice";
import { useOnScreen } from "@/lib/useOnScreen";

// Plays with Mei's saved voice. When the sound cannot load, a message says so and the button becomes Try again.
// The sound loads quietly when the button comes into view, so it plays at once after a tap.
export function PlayButton({
  text,
  label = "Play",
  className = "",
  follow,
  children = <Play size={16} aria-hidden="true" />,
}: {
  text: string;
  label?: string;
  className?: string;
  /** The name of the <FollowWords> that this button reads. */
  follow?: string;
  children?: ReactNode;
}) {
  const { play, speaking, loading, error } = useMeiVoice();
  const button = useRef<HTMLButtonElement>(null);
  useOnScreen(button, () => prepareVoice([{ text, lang: "zh" }]), text);
  useEffect(() => { if (error) showToast({ type: "error", ...errorLabel(error) }); }, [error]);

  return (
    <button
      ref={button}
      type="button"
      onClick={() => play([{ text, lang: "zh", follow }])}
      aria-label={error ? `${label}, try again` : label}
      aria-busy={loading}
      className={`play-button${speaking && !loading ? " play-button--on" : ""} ${className}`}
    >
      {loading ? <LoaderCircle size={18} className="spin" aria-hidden="true" /> : error ? <RotateCw size={18} aria-hidden="true" /> : children}
    </button>
  );
}
