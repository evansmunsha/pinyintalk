"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DraftAnswers } from "@/lib/teacher-draft";

const WAIT_MS = 3000;

// Saves the teacher form on the server by itself: three seconds after the last change, and when the person leaves the page.
// Nothing is sent when nothing changed, to save internet.
export function useTeacherDraft({ enabled, answers, startAt }: { enabled: boolean; answers: DraftAnswers; startAt: Date | null }) {
  const json = JSON.stringify(answers);
  const [savedAt, setSavedAt] = useState(startAt);
  const [failed, setFailed] = useState(false);
  const latest = useRef(json);
  const saved = useRef(json);
  const video = useRef<{ path: string | null; replaces: string | null } | null>(null);
  const running = useRef<Promise<void>>(Promise.resolve());
  const stopped = useRef(!enabled);

  // One save at a time, always with the newest words.
  const save = useCallback((): Promise<void> => {
    running.current = running.current.then(async () => {
      if (stopped.current || (latest.current === saved.current && !video.current)) return;
      const [sending, sendingVideo] = [latest.current, video.current];
      try {
        // "keepalive" lets the save finish while the page is closing.
        const response = await fetch("/api/teacher/draft", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: `{"answers":${sending}${sendingVideo ? `,"video":${JSON.stringify(sendingVideo)}` : ""}}` });
        if (!response.ok) throw new Error(String(response.status));
        saved.current = sending;
        if (video.current === sendingVideo) video.current = null;
        setSavedAt(new Date());
        setFailed(false);
      } catch {
        // The words stay in the form. The next change, or leaving the page, tries again.
        setFailed(true);
      }
    });
    return running.current;
  }, []);

  useEffect(() => {
    latest.current = json;
    if (!enabled || json === saved.current) return;
    const timer = setTimeout(() => void save(), WAIT_MS);
    return () => clearTimeout(timer);
  }, [json, enabled, save]);

  // Leaving the page: closing it, going to another app, or opening another page of this app.
  useEffect(() => {
    const leave = () => { if (document.visibilityState === "hidden") void save(); };
    const close = () => void save();
    document.addEventListener("visibilitychange", leave);
    window.addEventListener("pagehide", close);
    return () => {
      document.removeEventListener("visibilitychange", leave);
      window.removeEventListener("pagehide", close);
      void save();
    };
  }, [save]);

  return {
    savedAt,
    failed,
    // A new or removed video is saved at once, because an upload costs a lot of internet.
    saveVideo(path: string | null, replaces: string | null) {
      video.current = { path, replaces: video.current?.replaces ?? replaces };
      void save();
    },
    // Waits for a save that is still running, and stops saving. Used just before the form is sent.
    async pause() { stopped.current = true; await running.current; },
    resume() { stopped.current = !enabled; },
    // The form was sent: what is in it now is not a draft.
    finish() { saved.current = latest.current; video.current = null; setSavedAt(null); },
  };
}
