"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { LIMITS } from "@/lib/config";
import type { SayLanguage } from "@/lib/say-it";

// The browser's own live listening (Web Speech). It is free. The app gets only the words, never the recording.

type Heard = ArrayLike<{ isFinal: boolean; 0: { transcript: string; confidence: number } }>;
type Listener = {
  lang: string; continuous: boolean; interimResults: boolean; start: () => void; stop: () => void; abort: () => void;
  onstart: (() => void) | null; onresult: ((event: { results: Heard }) => void) | null; onerror: ((event: { error: string }) => void) | null; onend: (() => void) | null;
};

function listenerKind(): (new () => Listener) | undefined {
  const page = window as unknown as { SpeechRecognition?: new () => Listener; webkitSpeechRecognition?: new () => Listener };
  return page.SpeechRecognition ?? page.webkitSpeechRecognition;
}

// Below this the phone itself is not sure. Many phones send 0, which means "no number".
const SURE = 0.6;

// Chinese words stand together without a space. English words need one, also in the middle of a Chinese sentence.
const glue = (before: string, after: string, space: string) =>
  before && after ? `${before}${space || (/[a-z0-9]$/i.test(before) && /^[a-z0-9]/i.test(after) ? " " : "")}${after}` : before || after;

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
  return { text: parts.reduce((all, part) => glue(all, part, space), ""), sure };
}

// "network": the listening service of the browser could not be reached. "offline": the phone has no internet at all.
export type LiveProblem = "blocked" | "noMicrophone" | "network" | "offline" | "failed";
/** off: nothing listens. starting: the browser is not ready yet. on: it listens. closing: it waits for the last word. */
export type LivePhase = "off" | "starting" | "on" | "closing";
/** done: a tap on Done. paused: a tap on Pause. self: the browser or a long silence ended it. long: the sentence is full. */
export type LiveEnd = "done" | "paused" | "self" | "long" | LiveProblem;

const RETRY_AFTER = 1000;
// After a tap on Done the browser may still send the last word. Some phones never say that they stopped, so this is the longest wait.
const LAST_WORD = 1200;
// The browser may ask "May this site use the microphone?" in this time. After it, something is wrong.
const START_AFTER = 25_000;
const NOTHING_HEARD = 20_000;
const STOP_WHEN_SILENT = 60_000;
// A problem after this long is not a problem of the start.
const GOOD_RUN = 10_000;

const isProblem = (why: LiveEnd): why is LiveProblem => !["done", "paused", "self", "long"].includes(why);

function problemOf(error: string): LiveProblem {
  if (error === "not-allowed" || error === "service-not-allowed") return "blocked";
  if (error === "audio-capture") return "noMicrophone";
  if (error === "network") return navigator.onLine === false ? "offline" : "network";
  return "failed";
}

type Options = {
  /** Called one time at every end, good or bad, with all words of the sentence. */
  onEnd: (text: string, sure: boolean, why: LiveEnd) => void;
  /** The browser listens now. The page may open its own recording before it says "Speak now". */
  onOpen?: () => Promise<void>;
  onClose?: () => void;
};

export function useLiveWords(options: Options) {
  const [phase, setPhase] = useState<LivePhase>("off");
  const [text, setText] = useState("");
  const [quiet, setQuiet] = useState(false);
  const [ended, setEnded] = useState<LiveEnd | null>(null);
  // The sentence that is spoken now. Only the newest one may change the page.
  const now = useRef<{ finish: (why: LiveEnd) => void; leave: () => void; drop: () => void } | null>(null);
  const calls = useRef(options);
  useEffect(() => { calls.current = options; });
  // The server cannot know it, so the page first acts as if it works.
  const works = useSyncExternalStore(() => () => undefined, () => Boolean(listenerKind()), () => true);

  // Stops and forgets everything. Nothing is saved.
  const cancel = useCallback(() => {
    now.current?.drop();
    now.current = null;
    setPhase("off");
    setText("");
    setQuiet(false);
    setEnded(null);
  }, []);

  useEffect(() => {
    // Another app or another tab is in front: the microphone is let go. The words stay.
    const away = () => { if (document.visibilityState === "hidden") now.current?.leave(); };
    document.addEventListener("visibilitychange", away);
    return () => {
      document.removeEventListener("visibilitychange", away);
      now.current?.drop();
      now.current = null;
    };
  }, []);

  // "keep" are the words of the same sentence from before a pause. The new words come behind them.
  const start = useCallback((language: SayLanguage, keep?: { text: string; sure: boolean }) => {
    const Kind = listenerKind();
    if (!Kind) return;
    now.current?.drop();
    const space = language === "zh" ? "" : " ";
    let live: Listener | null = null;
    let heard = keep ?? { text: "", sure: true };
    // Words since the last tap on the microphone.
    let fresh = false;
    let fails = 0;
    let retryTimer = 0;
    let startTimer = 0;
    let closeTimer = 0;
    let lastWord = Date.now();
    let why: LiveEnd | null = null;

    // Lets go of the microphone. A late answer of the old listener is not heard any more.
    const release = () => {
      [retryTimer, startTimer, closeTimer].forEach((timer) => window.clearTimeout(timer));
      const old = live;
      live = null;
      old?.abort();
    };
    const drop = () => {
      window.clearInterval(watch);
      release();
      calls.current.onClose?.();
    };
    // The end, good or bad. Every way out goes through here, so the button can never stay red.
    // Words that were heard are never lost: they stay on the screen.
    const end = (reason: LiveEnd) => {
      if (now.current !== me) return;
      now.current = null;
      drop();
      setPhase("off");
      setQuiet(false);
      setEnded(reason);
      calls.current.onEnd(heard.text, heard.sure, reason);
    };
    const me = {
      drop,
      leave: () => end("self"),
      finish: (reason: LiveEnd) => {
        if (why) return;
        why = reason;
        window.clearTimeout(retryTimer);
        if (!live) return end(reason);
        setPhase("closing");
        live.stop();
        closeTimer = window.setTimeout(() => end(reason), LAST_WORD);
      },
    };
    // Long silences. The page says so after 20 seconds and stops after 60.
    const watch = window.setInterval(() => {
      const silent = Date.now() - lastWord;
      if (silent >= STOP_WHEN_SILENT) me.finish("self");
      else setQuiet(silent >= NOTHING_HEARD);
    }, 1000);

    const listen = () => {
      const before = heard;
      const mine = new Kind();
      live = mine;
      let opened = 0;
      mine.lang = language === "zh" ? "zh-CN" : "en-US";
      mine.continuous = true;
      mine.interimResults = true;
      mine.onstart = () => {
        if (live !== mine || why) return;
        window.clearTimeout(startTimer);
        opened = Date.now();
        // "Speak now" comes only when everything listens. The own recording gets one second at most.
        const ready = () => {
          if (live !== mine || why) return;
          lastWord = Date.now();
          setPhase("on");
        };
        void Promise.race([calls.current.onOpen?.(), new Promise((resolve) => window.setTimeout(resolve, 1000))]).then(ready, ready);
      };
      mine.onresult = (event) => {
        if (live !== mine) return;
        const next = joinWords(event.results, space);
        const all = glue(before.text, next.text, space);
        // The sentence is full. What was there before stays.
        if (all.length > LIMITS.sayItLetters) return end("long");
        if (all !== heard.text) {
          lastWord = Date.now();
          setQuiet(false);
        }
        if (next.text) fresh = true;
        heard = { text: all, sure: before.sure && next.sure };
        setText(all);
      };
      mine.onerror = ({ error }) => {
        if (live !== mine || error === "no-speech" || error === "aborted") return;
        const problem = problemOf(error);
        if (problem === "blocked" || problem === "noMicrophone") return end(problem);
        // Words were heard already, or the person tapped Done: a normal end, without an error.
        if (why) return end(why);
        if (fresh) return end("self");
        if (problem !== "network") return end(problem);
        if (opened && Date.now() - opened > GOOD_RUN) fails = 0;
        fails += 1;
        if (fails > 1) return end("network");
        // One quiet second try.
        release();
        setPhase("starting");
        retryTimer = window.setTimeout(listen, RETRY_AFTER);
      };
      // It ends after a tap, and also by itself after a silence or a time limit of the browser. That is never an error.
      mine.onend = () => { if (live === mine) end(why ?? "self"); };
      startTimer = window.setTimeout(() => end("failed"), START_AFTER);
      try {
        mine.start();
      } catch {
        end("failed");
      }
    };

    now.current = me;
    setText(heard.text);
    setQuiet(false);
    setEnded(null);
    setPhase("starting");
    listen();
  }, []);

  /** The sentence is finished. The last word may still come for about a second. */
  const stop = useCallback(() => now.current?.finish("done"), []);
  /** Stops listening, but the sentence is not finished yet. */
  const pause = useCallback(() => now.current?.finish("paused"), []);

  /** Done after a pause: nothing listens, and the sentence cannot go on any more. */
  const settle = useCallback(() => setEnded("done"), []);

  return { works, phase, listening: phase !== "off", text, quiet, ended, problem: ended && isProblem(ended) ? ended : null, start, stop, pause, settle, cancel };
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
