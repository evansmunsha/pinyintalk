"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Eraser, LoaderCircle, Mic, RotateCcw, Square, Volume2 } from "lucide-react";
import { logListenProblemAction } from "@/app/actions/listen-problem";
import { finishSayItAction } from "@/app/actions/say-it";
import { Bi, ErrorBox } from "@/components/Bi";
import { MicProblem } from "@/components/MicProblem";
import { SayWords } from "@/components/SayWords";
import { ToneFeedback } from "@/components/ToneFeedback";
import { VoiceProblem } from "@/components/VoiceProblem";
import { orNetworkError } from "@/lib/safe-action";
import { SAY_LANGUAGES, sayVoice, type SayLanguage, type SayWord } from "@/lib/say-it";
import { MISHEARD } from "@/lib/tone-analysis";
import { T } from "@/lib/ui-text";
import { useChatScroll } from "@/lib/useChatScroll";
import { browserName, useLiveWords } from "@/lib/useLiveWords";
import { useMeiVoice } from "@/lib/useMeiVoice";

const REMEMBER = "say-it-language";

function savedLanguage(): SayLanguage {
  try {
    return window.localStorage.getItem(REMEMBER) === "en" ? "en" : "zh";
  } catch {
    return "zh";
  }
}

type Finished = { words: SayWord[]; english: string; saved?: "yes" | "full" | "off" };

// The tab "Say it" beside Talk and Type. The person speaks and sees every word at once, with pinyin and English.
// It uses the listening of the phone, so it takes no message with Mei. The bar at the bottom is always visible.
export function SayIt({ head }: { head: ReactNode }) {
  const remembered = useSyncExternalStore(() => () => undefined, savedLanguage, () => "zh" as const);
  const [chosen, setChosen] = useState<SayLanguage | null>(null);
  const language = chosen ?? remembered;
  const [toWords, setToWords] = useState<((text: string) => SayWord[]) | null>(null);
  const [finished, setFinished] = useState<Finished | null>(null);
  const [sure, setSure] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const voice = useMeiVoice();
  const listRef = useRef<HTMLDivElement>(null);
  const run = useRef(0);

  // The pinyin of all words is a big file. It loads when this tab opens.
  useEffect(() => {
    let here = true;
    import("@/lib/say-it-words").then((file) => { if (here) setToWords(() => file.toWords); }, () => { if (here) setError("The pinyin could not load. Please open this page again."); });
    return () => { here = false; };
  }, []);

  const live = useLiveWords((text, isSure) => void finish(text, isSure));
  const words = useMemo(() => (language === "zh" ? toWords?.(live.text) ?? [] : []), [language, live.text, toWords]);
  const shown = finished?.words ?? words;
  const english = language === "en" ? live.text : finished?.english ?? "";
  const empty = !live.text;

  useChatScroll(listRef, 0, `${shown.length}|${english}|${live.listening}|${busy}|${error}|${live.problem}`);

  // The admin sees how often the listening fails: only the kind and the browser, at most once a day for each person.
  const { problem } = live;
  useEffect(() => {
    if (!problem || problem === "offline") return;
    void logListenProblemAction({ kind: problem === "network" || problem === "blocked" ? problem : "other", browser: browserName() }).catch(() => undefined);
  }, [problem]);

  // The person stopped: the English comes, and the sentence goes to History.
  async function finish(text: string, isSure: boolean) {
    const id = ++run.current;
    const heard = language === "zh" ? toWords?.(text) ?? [] : [];
    setSure(isSure);
    if (language === "zh" && heard.length === 0) return;
    setBusy(true);
    const result = await orNetworkError(finishSayItAction({ language, text, words: heard }));
    // Cleared, or a new sentence was started in that time.
    if (id !== run.current) return;
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setFinished(result);
  }

  function clear() {
    run.current += 1;
    voice.stop();
    live.cancel();
    setFinished(null);
    setBusy(false);
    setError("");
    setSure(true);
  }

  function microphone() {
    if (live.listening) return live.stop();
    clear();
    live.start(language);
  }

  function choose(next: SayLanguage) {
    if (next === language) return;
    clear();
    setChosen(next);
    try {
      window.localStorage.setItem(REMEMBER, next);
    } catch {
      // A private window cannot remember it. It still works for now.
    }
  }

  return (
    <div className="chat-body">
      <div className="chat-head">{head}</div>
      <div className="say-top">
        <div className="say-languages" role="group" aria-label="The language you speak">
          {(["zh", "en"] as const).map((key) => (
            <button key={key} type="button" className="button" aria-pressed={language === key} onClick={() => choose(key)}><Bi label={SAY_LANGUAGES[key]} reportable={false} /></button>
          ))}
        </div>
        <Bi className="say-small" label={{ py: "Miǎnfèi, bú yòng Mei de xiāoxi", en: "Free. It uses no messages with Mei." }} reportable={false} />
      </div>

      <div ref={listRef} className="chat-list thin-scroll">
        {empty && !live.listening && !live.problem && live.works && (
          <div className="chat-empty">
            <Bi label={{ py: "Diǎn màikèfēng, shuō yí jù huà", en: "Tap the microphone and say a sentence." }} reportable={false} />
            <Bi className="say-small" label={{ py: "Zhǐ bǎocún wénzì, bù bǎocún lùyīn", en: "Only the words are saved, never your voice." }} reportable={false} />
          </div>
        )}
        {(live.listening || !empty) && (
          <div className="card say-card">
            {language === "zh" ? <SayWords words={shown} live={live.listening} /> : <p className="say-english">{live.text}{live.listening && <span className="say-cursor" aria-hidden="true" />}</p>}
            {live.listening && empty && <Bi label={{ py: "Wǒ zài tīng", en: "I am listening…" }} reportable={false} />}
            {!live.listening && language === "zh" && (
              <div className="say-meaning" role="status">
                {busy ? <><LoaderCircle size={18} className="spin" aria-hidden="true" /><Bi label={{ py: "Zhèngzài zhǎo yìsi", en: "Finding the meaning…" }} reportable={false} /></> : english && <p>I said, {english}</p>}
              </div>
            )}
            {!live.listening && !sure && <ToneFeedback feedback={MISHEARD} />}
            {language === "zh" && !empty && <Bi className="say-small" label={{ py: "Zhè shì shǒujī cāi de", en: "It is the phone’s guess, so tones can differ." }} reportable={false} />}
            {finished?.saved === "yes" && <Link href="/history?tab=sayit" className="say-small say-saved"><Bi label={{ py: "Yǐ bǎocún zài Lìshǐ", en: "Saved in History" }} reportable={false} /></Link>}
            {finished?.saved === "full" && <Link href="/history?tab=sayit" className="say-small say-saved"><Bi label={{ py: "Lìshǐ mǎn le, zhè jù méi bǎocún", en: "History is full, so this one is not saved." }} reportable={false} /></Link>}
          </div>
        )}
        {!live.works && (
          <div className="app-quote" role="alert"><Bi label={{ py: "Zhège liúlǎnqì bù néng tīng nǐ shuōhuà. Qǐng yòng Chrome huò Safari", en: "This browser cannot listen to you. Please open the app in Chrome or Safari." }} reportable={false} /></div>
        )}
        {(live.problem === "blocked" || live.problem === "noMicrophone") && <MicProblem state={live.problem === "blocked" ? "blocked" : "error"} />}
        {live.problem === "offline" && <ErrorBox message="Network problem. Please try again." />}
        {/* This error comes from the browser, not from our server. Talk with Mei uses another way, so it still works. */}
        {live.problem === "network" && (
          <div className="app-quote form-stack" role="alert">
            <Bi label={{ py: "Shǒujī de tīnglì fúwù lián bú shàng. Zhè bú shì nǐ de wǎngluò wèntí. Zài shì yí cì, huòzhě gēn Mei shuōhuà", en: "The phone’s listening service could not be reached. This is not your internet. Try again, or use Talk with Mei." }} reportable={false} />
            <div className="form-actions">
              <button type="button" className="button primary" onClick={microphone}><RotateCcw size={18} aria-hidden="true" /><Bi label={{ py: "Zài shì yí cì", en: "Try again" }} reportable={false} /></button>
              <Link href="/mei" className="button"><Mic size={18} aria-hidden="true" /><Bi label={{ py: "Gēn Mei shuōhuà", en: "Talk with Mei" }} reportable={false} /></Link>
            </div>
          </div>
        )}
        {live.problem === "failed" && <ErrorBox message="The phone could not listen. Please try again." />}
        <ErrorBox message={error} />
        <VoiceProblem voice={voice} />
      </div>

      {/* Clear, the microphone and Hear Mei. They never move and are never covered. */}
      <div className="chat-bar say-bar">
        <button type="button" className="button say-side" disabled={empty && !live.listening && !live.problem && !error} onClick={clear}><Eraser size={20} aria-hidden="true" /><Bi label={{ py: "Qīngkōng", en: "Clear" }} align="center" reportable={false} /></button>
        <button type="button" className="chat-mic" disabled={!live.works || (language === "zh" && !toWords)} data-recording={live.listening ? "" : undefined} aria-label={live.listening ? "Stop" : "Tap and speak"} onClick={microphone}>
          {live.listening ? <Square size={28} aria-hidden="true" /> : <Mic size={34} aria-hidden="true" />}
        </button>
        <button type="button" className="button say-side" disabled={!finished || live.listening} aria-busy={voice.loading} onClick={() => finished && void voice.play([sayVoice({ language, words: finished.words, english: finished.english })])}>
          {voice.loading ? <LoaderCircle size={20} className="spin" aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}<Bi label={T.hearMei} align="center" reportable={false} />
        </button>
      </div>
    </div>
  );
}
