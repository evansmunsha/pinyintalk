"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { recordAnswerAction } from "@/app/actions/phrases";

const TRY_AGAIN = 10_000;

type Answer = { key: string; phraseId: string; correct: boolean };

// Sends the answers of Review, one after the other. An answer that could not be sent stays in the list, only on this page,
// and is sent again when the internet is back, every 10 seconds, and with the next answer.
// Each answer has its own key, so the server never counts it twice (recordAnswerAction).
export function useKeptAnswers() {
  const list = useRef<Answer[]>([]);
  const sending = useRef(false);
  /** Why answers are waiting, or null when all are saved. */
  const [waiting, setWaiting] = useState<"offline" | "problem" | null>(null);

  const send = useCallback(async () => {
    if (sending.current) return;
    sending.current = true;
    try {
      while (list.current.length > 0) {
        const { key, phraseId, correct } = list.current[0];
        // An answer like "Phrase not found" is final: the phrase was deleted, so there is nothing to count.
        await recordAnswerAction(phraseId, correct, key);
        list.current.shift();
      }
      setWaiting(null);
    } catch {
      setWaiting(navigator.onLine === false ? "offline" : "problem");
    } finally {
      sending.current = false;
    }
  }, []);

  const keep = useCallback((phraseId: string, correct: boolean) => {
    const key = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    list.current.push({ key, phraseId, correct });
    void send();
  }, [send]);

  useEffect(() => {
    if (!waiting) return;
    const again = () => void send();
    window.addEventListener("online", again);
    const timer = window.setInterval(again, TRY_AGAIN);
    return () => {
      window.removeEventListener("online", again);
      window.clearInterval(timer);
    };
  }, [waiting, send]);

  return { keep, send, waiting };
}
