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

// "network": the listening service of the browser could not be reached. "offline": the phone has no internet at all.
export type LiveProblem = "blocked" | "noMicrophone" | "network" | "offline" | "failed" | null;

const RETRY_AFTER = 1000;
// Some phones never say that they stopped. After this time the app stops by itself, so the page is never stuck.
const STOP_AFTER = 3000;

function problemOf(error: string): Exclude<LiveProblem, null> {
  if (error === "not-allowed" || error === "service-not-allowed") return "blocked";
  if (error === "audio-capture") return "noMicrophone";
  if (error === "network") return navigator.onLine === false ? "offline" : "network";
  return "failed";
}

export function useLiveWords(onDone: (text: string, sure: boolean) => void) {
  const [listening, setListening] = useState(false);
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<LiveProblem>(null);
  // The sentence that is spoken now. Only the newest one may change the page.
  const now = useRef<{ stop: () => void; drop: () => void } | null>(null);
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; }, [onDone]);
  // The server cannot know it, so the page first acts as if it works.
  const works = useSyncExternalStore(() => () => undefined, () => Boolean(listenerKind()), () => true);

  // Stops and forgets everything. Nothing is saved.
  const cancel = useCallback(() => {
    now.current?.drop();
    now.current = null;
    setListening(false);
    setText("");
    setProblem(null);
  }, []);

  useEffect(() => () => { now.current?.drop(); now.current = null; }, []);

  const start = useCallback((language: SayLanguage) => {
    const Kind = listenerKind();
    if (!Kind) return;
    now.current?.drop();
    const space = language === "zh" ? "" : " ";
    let live: Listener | null = null;
    let timer = 0;
    let retried = false;
    let heard = { text: "", sure: true };

    // Lets go of the microphone. A late answer of the old listener is not heard any more.
    const drop = () => {
      window.clearTimeout(timer);
      const old = live;
      live = null;
      old?.abort();
    };
    // The end, good or bad. Words that were heard are never lost: they stay on the screen and are finished.
    const end = (why: LiveProblem) => {
      if (now.current !== me) return;
      now.current = null;
      drop();
      setListening(false);
      setProblem(why);
      if (heard.text) done.current(heard.text, heard.sure);
    };
    const me = {
      drop,
      stop: () => {
        window.clearTimeout(timer);
        if (!live) return end(null);
        live.stop();
        timer = window.setTimeout(() => end(null), STOP_AFTER);
      },
    };

    const listen = () => {
      // After a second try the new words come behind the ones from before.
      const before = heard;
      const mine = new Kind();
      live = mine;
      mine.lang = language === "zh" ? "zh-CN" : "en-US";
      mine.continuous = true;
      mine.interimResults = true;
      mine.onresult = (event) => {
        if (live !== mine) return;
        const next = joinWords(event.results, space);
        const all = [before.text, next.text].filter(Boolean).join(space);
        if (all.length > LIMITS.sayItLetters) return me.stop();
        heard = { text: all, sure: before.sure && next.sure };
        setText(all);
      };
      mine.onerror = ({ error }) => {
        if (live !== mine || error === "no-speech" || error === "aborted") return;
        const why = problemOf(error);
        if (why !== "network" || retried) return end(why);
        // One quiet second try. The page still says "I am listening".
        retried = true;
        drop();
        timer = window.setTimeout(listen, RETRY_AFTER);
      };
      // It ends after a tap on stop, and also by itself after a long silence. Both mean: the sentence is finished.
      mine.onend = () => { if (live === mine) end(null); };
      try {
        mine.start();
      } catch {
        end("failed");
      }
    };

    now.current = me;
    setText("");
    setProblem(null);
    setListening(true);
    listen();
  }, []);

  const stop = useCallback(() => now.current?.stop(), []);

  return { works, listening, text, problem, start, stop, cancel };
}

// The name of the browser, for the one line in the Activity log.
export function browserName() {
  const words = navigator.userAgent;
  if (/SamsungBrowser/i.test(words)) return "Samsung Internet";
  if (/Edg(e|A|iOS)?\//i.test(words)) return "Edge";
  if (/OPR\/|Opera|OPT\//i.test(words)) return "Opera";
  if (/Firefox|FxiOS/i.test(words)) return "Firefox";
  if (/Chrome|CriOS/i.test(words)) return "Chrome";
  return /Safari/i.test(words) ? "Safari" : "Another browser";
}
