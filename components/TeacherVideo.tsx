"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { Bi } from "@/components/Bi";

// A teacher's introduction video. Nothing is downloaded until the person taps play.
export function TeacherVideo({ userId, waiting = false }: { userId: string; /** The new video that still waits for the admin. */ waiting?: boolean }) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  if (failed) return <p role="alert" className="form-error">The video could not be played. Please reload the page.</p>;
  if (open) {
    return <video className="form-video" src={`/api/teacher/video/${encodeURIComponent(userId)}${waiting ? "?version=new" : ""}`} controls autoPlay playsInline controlsList="nodownload" onError={() => setFailed(true)} />;
  }
  return (
    <button type="button" className="button" onClick={() => setOpen(true)}>
      <Play size={16} aria-hidden="true" />
      <Bi label={{ py: "Kàn shìpín", en: "Watch the video" }} reportable={false} />
    </button>
  );
}
