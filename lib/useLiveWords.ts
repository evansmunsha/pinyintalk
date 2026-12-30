"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { LIMITS } from "@/lib/config";
import type { SayLanguage } from "@/lib/say-it";

// The browser's own live listening (Web Speech). It is free. The app gets only the words, never the recording.

type Heard = ArrayLike<{ isFinal: boolean; 0: { transcript: string; confidence: number } }>;
type Listener = {
  lang: string; continuous: boolean; interimResults: boolean; start: () => void; stop: () => void; abort: () => void;
  onresult: ((event: { results: Heard }) => void) | null; onerror: ((event: { error: string }) => void) | null; onend: (() => void) | null;
};

function listenerKind(): (new () => Listener) | undefined {
  const page = window as unknown as { SpeechRecognition?: new () => Listener; webkitSpeechRecognition?: new () => Listener };
  return page.SpeechRecognition ?? page.webkitSpeechRecognition;
}

// Below this the phone itself is not sure. Many phones send 0, which means "no number".
const SURE = 0.6;

// Some Android phones send the same sentence again and again, each time a little longer. Then the longest one counts.
function joinWords(results: Heard, space: string): { text: string; sure: boolean } {
  const parts: string[] = [];
  let sure = true;
  for (let i = 0; i < results.length; i++) {
    const { transcript, confidence } = results[i][0];
    const words = transcript.trim();
    const before = parts.at(-1);
    if (before !== undefined && words.startsWith(before)) parts[parts.length - 1] = words;
    else if (words) parts.push(words);
    if (results[i].isFinal && confidence > 0 && confidence < SURE) sure = false;
  }
  return { text: parts.join(space), sure };
}

export type LiveProblem = "blocked" | "noMicrophone" | "network" | "failed" | null;

export function useLiveWords(onDone: (text: string, sure: boolean) => void) {
  const [listening, setListening] = useState(false);
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<LiveProblem>(null);
  const listener = useRef<Listener | null>(null);
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; }, [onDone]);
  // The server cannot know it, so the page first acts as if it works.
  const works = useSyncExternalStore(() => () => undefined, () => Boolean(listenerKind()), () => true);

  // Stops and forgets everything. Nothing is saved.
  const cancel = useCallback(() => {
    const old = listener.current;
    listener.current = null;
    old?.abort();
    setListening(false);
    setText("");
    setProblem(null);
  }, []);

  useEffect(() => () => { const old = listener.current; listener.current = null; old?.abort(); }, []);

  const start = useCallback((language: SayLanguage) => {
    const Kind = listenerKind();
    if (!Kind) return;
    listener.current?.abort();
    const live = new Kind();
    listener.current = live;
    let heard = { text: "", sure: true };
    live.lang = language === "zh" ? "zh-CN" : "en-US";
    live.continuous = true;
    live.interimResults = true;
    live.onresult = (event) => {
      if (listener.current !== live) return;
      const next = joinWords(event.results, language === "zh" ? "" : " ");
      if (next.text.length > LIMITS.sayItLetters) return live.stop();
      heard = next;
      setText(next.text);
    };
    live.onerror = ({ error }) => {
      if (listener.current !== live || error === "no-speech" || error === "aborted") return;
      setProblem(error === "not-allowed" || error === "service-not-allowed" ? "blocked" : error === "audio-capture" ? "noMicrophone" : error === "network" ? "network" : "failed");
    };
    // It ends after a tap on stop, and also by itself after a long silence. Both mean: the sentence is finished.
    live.onend = () => {
      if (listener.current !== live) return;
      listener.current = null;
      setListening(false);
      if (heard.text) done.current(heard.text, heard.sure);
    };
    setText("");
    setProblem(null);
    try {
      live.start();
      setListening(true);
    } catch {
      listener.current = null;
      setProblem("failed");
    }
  }, []);

  const stop = useCallback(() => listener.current?.stop(), []);

  return { works, listening, text, problem, start, stop, cancel };
}
