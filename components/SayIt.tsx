"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { BadgeCheck, Check, Ear, Eraser, Headphones, LoaderCircle, Mic, Pause, RotateCcw, Square, Volume2 } from "lucide-react";
import { logListenProblemAction } from "@/app/actions/listen-problem";
import { finishSayItAction, saveCheckedAction } from "@/app/actions/say-it";
import { Bi, ErrorBox } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { MicProblem } from "@/components/MicProblem";
import { MisheardQuestion } from "@/components/MisheardQuestion";
import { SayWords } from "@/components/SayWords";
import { WrongWordsButton } from "@/components/Thread";
import { ToneFeedback } from "@/components/ToneFeedback";
import { VoiceProblem } from "@/components/VoiceProblem";
import { WrongWordsDialog } from "@/components/WrongWordsDialog";
import { LIMITS } from "@/lib/config";
import { silence, usePlayer } from "@/lib/player";
import { orNetworkError } from "@/lib/safe-action";
import { SAY_LANGUAGES, sayVoice, type CheckedSentence, type SayLanguage, type SayWord } from "@/lib/say-it";
import { makeSayRecorder } from "@/lib/say-it-recorder";
import { compareSaid, MISHEARD } from "@/lib/tone-analysis";
import { T } from "@/lib/ui-text";
import { useChatScroll } from "@/lib/useChatScroll";
import { browserName, useLiveWords, type LiveEnd } from "@/lib/useLiveWords";
import { useMeiVoice } from "@/lib/useMeiVoice";

const REMEMBER = "say-it-language";
// How often Say it worked on this phone. The line about headphones goes away after three times.
const WORKED = "say-it-worked";
const HINT_TIMES = 3;

const CHECK = { py: "Qǐng Mei jiǎnchá yíxià", en: "Check with Mei" };

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // A private window cannot remember it. It still works for now.
  }
}

const never = () => () => undefined;

type Finished = { words: SayWord[]; english: string; saved?: "yes" | "full" | "off" };

// The tab "Say it" beside Talk and Type. The person speaks and sees every word at once, with pinyin and English.
// It uses the listening of the phone, so it takes no message with Mei. Only "Check with Mei" does.
// One sentence can have pauses. It is finished, translated and saved after Done, when the phone stops by itself, or when the person leaves.
export function SayIt({ head, checksLeft }: { head: ReactNode; /** Messages with Mei that are left today. A check uses one. */ checksLeft: number }) {
  const remembered = useSyncExternalStore<SayLanguage>(never, () => (read(REMEMBER) === "en" ? "en" : "zh"), () => "zh");
  const worked = useSyncExternalStore(never, () => Number(read(WORKED)) || 0, () => HINT_TIMES);
  const [chosen, setChosen] = useState<SayLanguage | null>(null);
  const language = chosen ?? remembered;
  const [toWords, setToWords] = useState<((text: string) => SayWord[]) | null>(null);
  const [finished, setFinished] = useState<Finished | null>(null);
  const [sure, setSure] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [left, setLeft] = useState(checksLeft);
  const [checking, setChecking] = useState(false);
  // Mei heard it and is sure, or the person said "Yes".
  const [checked, setChecked] = useState<CheckedSentence | null>(null);
  // Mei heard something, but she is not sure. She waits for "Yes".
  const [doubt, setDoubt] = useState<CheckedSentence | null>(null);
  const [recorded, setRecorded] = useState(0);
  const [asking, setAsking] = useState<"unknown" | "typing" | null>(null);
  const [meant, setMeant] = useState<{ said: string; round: number } | null>(null);
  const voice = useMeiVoice();
  const player = usePlayer();
  const listRef = useRef<HTMLDivElement>(null);
  const [recorder] = useState(makeSayRecorder);
  // Goes up with everything that makes an older answer of the server useless.
  const run = useRef(0);
  // One number for each sentence, and its line in History. More words after a pause change the same line.
  const sentence = useRef(0);
  const entryId = useRef<string | null>(null);
  // Words that are not finished yet. They are saved when the person leaves the page.
  const waiting = useRef<{ language: SayLanguage; text: string; words: SayWord[] } | null>(null);

  // The pinyin of all words is a big file. It loads when this tab opens.
  useEffect(() => {
    let here = true;
    import("@/lib/say-it-words").then((file) => { if (here) setToWords(() => file.toWords); }, () => { if (here) setError("The pinyin could not load. Please open this page again."); });
    return () => { here = false; };
  }, []);

  const live = useLiveWords({ onEnd: ended, onOpen: () => (language === "zh" ? recorder.open() : Promise.resolve()), onClose: recorder.close });
  const heardWords = useMemo(() => (language === "zh" ? toWords?.(live.text) ?? [] : []), [language, live.text, toWords]);
  const shown = doubt?.words ?? checked?.words ?? finished?.words ?? heardWords;
  const english = doubt?.english ?? checked?.english ?? (language === "en" ? live.text : finished?.english ?? "");
  const empty = !live.text;
  const { listening, problem } = live;
  const paused = live.ended === "paused";
  const full = live.ended === "long";
  // The same sentence can go on after a pause, or after the phone stopped by itself.
  const mayGoOn = !empty && !listening && !checked && !doubt && !full && (paused || live.ended === "self" || problem !== null);

  useChatScroll(listRef, 0, `${shown.length}|${english}|${live.phase}|${live.quiet}|${busy}|${checking}|${error}|${problem}|${!!doubt}`);

  // The admin sees how often the listening fails: only the kind and the browser, at most once a day for each person.
  useEffect(() => {
    if (!problem || problem === "offline") return;
    void logListenProblemAction({ kind: problem === "network" || problem === "blocked" ? problem : "other", browser: browserName() }).catch(() => undefined);
  }, [problem]);

  // A sound or a video of the app starts: the microphone pauses, so it never writes down what the speaker says.
  const { pause } = live;
  useEffect(() => { if (player.playing && listening) pause(); }, [player.playing, listening, pause]);

  useEffect(() => { waiting.current = !empty && (listening || paused) ? { language, text: live.text, words: heardWords } : null; });
  // Leaving finishes the sentence: it is translated and saved, and nothing is shown any more.
  useEffect(() => () => {
    const rest = waiting.current;
    waiting.current = null;
    recorder.clear();
    if (rest && (rest.language === "en" || rest.words.length > 0)) void finishSayItAction({ ...rest, entryId: entryId.current }).catch(() => undefined);
  }, [recorder]);

  // The phone stopped listening. After a pause the words wait. In every other case the sentence is finished.
  function ended(text: string, isSure: boolean, why: LiveEnd) {
    setRecorded(recorder.seconds());
    setSure(isSure);
    if (text && why !== "paused") void finish(text);
  }

  // The English comes, and the sentence goes to History.
  async function finish(text: string) {
    const id = ++run.current;
    const mine = sentence.current;
    const words = language === "zh" ? toWords?.(text) ?? [] : [];
    if (language === "zh" && words.length === 0) return;
    write(WORKED, String((Number(read(WORKED)) || 0) + 1));
    setBusy(true);
    const result = await orNetworkError(finishSayItAction({ language, text, words, entryId: entryId.current }));
    if (result.ok && mine === sentence.current) entryId.current = result.entryId;
    // Cleared, or the person went on in that time.
    if (id !== run.current) return;
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setFinished(result);
  }

  function clear() {
    run.current += 1;
    sentence.current += 1;
    entryId.current = null;
    waiting.current = null;
    voice.stop();
    live.cancel();
    recorder.clear();
    setRecorded(0);
    setFinished(null);
    setBusy(false);
    setChecking(false);
    setChecked(null);
    setDoubt(null);
    setMeant(null);
    setError("");
    setSure(true);
  }

  // The round button: speak, go on, or Done.
  function microphone() {
    if (listening) return live.stop();
    const before = mayGoOn ? { text: live.text, sure } : undefined;
    if (before) {
      run.current += 1;
      setFinished(null);
      setBusy(false);
      setMeant(null);
      setError("");
    } else clear();
    voice.stop();
    silence();
    live.start(language, before);
  }

  function choose(next: SayLanguage) {
    if (next === language) return;
    const rest = waiting.current;
    if (rest) void finishSayItAction({ ...rest, entryId: entryId.current }).catch(() => undefined);
    clear();
    setChosen(next);
    write(REMEMBER, next);
  }

  // These words are now the sentence, here and in History.
  function accept(heard: CheckedSentence) {
    setDoubt(null);
    setChecked(heard);
    if (entryId.current) void saveCheckedAction({ entryId: entryId.current, words: heard.words, english: heard.english }).catch(() => undefined);
  }

  // Sends the recording to Mei. Only here, and only after the tap.
  async function check() {
    if (checking || left <= 0) return;
    const id = ++run.current;
    voice.stop();
    setAsking(null);
    setMeant(null);
    setError("");
    setChecking(true);
    try {
      const sound = await recorder.file();
      if (id !== run.current) return;
      if (!sound) throw new Error("The recording was empty. Please say it again.");
      const form = new FormData();
      form.append("audio", sound, "speech.wav");
      const response = await fetch("/api/say-it/check", { method: "POST", body: form });
      const data = (await response.json()) as CheckedSentence & { remaining?: number; error?: string };
      if (typeof data.remaining === "number") setLeft(data.remaining);
      if (id !== run.current) return;
      if (!response.ok) throw new Error(data.error ?? "Could not understand the recording");
      if (data.sure) accept(data);
      else setDoubt(data);
    } catch (problem) {
      if (id === run.current) setError(problem instanceof TypeError ? "Network problem. Please try again." : problem instanceof Error ? problem.message : "Something went wrong");
    } finally {
      if (id === run.current) setChecking(false);
    }
  }

  const mayCheck = language === "zh" && !listening && !paused && !busy && !empty && !checked && !doubt && recorded > 0;
  const tooLong = recorded > LIMITS.sayItCheckSeconds;
  const heardPinyin = shown.map((word) => word.py).join(" ");
  const speakable = checked ?? finished;
  const main = listening ? (live.phase === "starting" ? { py: "Tíngzhǐ", en: "Stop" } : { py: "Wánchéng", en: "Done" }) : mayGoOn ? { py: "Jìxù", en: "Continue" } : { py: "Shuō", en: "Speak" };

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
        {empty && !listening && !problem && live.works && (
          <div className="chat-empty">
            {live.ended === "self"
              ? <Bi label={{ py: "Diǎn màikèfēng, zài tīng yí cì", en: "Tap the microphone to listen again." }} reportable={false} />
              : <Bi label={{ py: "Diǎn màikèfēng, shuō yí jù huà", en: "Tap the microphone and say a sentence." }} reportable={false} />}
            <Bi className="say-small" label={{ py: "Zhǐ bǎocún wénzì, bù bǎocún lùyīn", en: "Only the words are saved, never your voice." }} reportable={false} />
          </div>
        )}
        {(listening || !empty) && (
          <div className="card say-card">
            {!empty && (language === "zh"
              ? <SayWords words={shown} live={live.phase === "on"} wait={listening || paused || busy} onUnknown={() => setAsking("unknown")} />
              : <p className="say-english">{live.text}{live.phase === "on" && <span className="say-cursor" aria-hidden="true" />}</p>)}
            {listening && (
              <div className="say-state" role="status" data-ready={live.phase === "on" ? "" : undefined}>
                {live.phase === "on" ? <Ear size={18} aria-hidden="true" /> : <LoaderCircle size={18} className="spin" aria-hidden="true" />}
                <Bi label={live.phase === "starting" ? { py: "Zhèngzài zhǔnbèi", en: "Getting ready…" }
                  : live.phase === "closing" ? { py: "Děng zuìhòu yí gè cí", en: "Waiting for the last word…" }
                  : live.quiet ? { py: "Hái méi tīngdào. Qǐng shuōhuà, huòzhě diǎn màikèfēng tíngzhǐ", en: "Nothing heard yet. Speak, or tap the microphone to stop." }
                  : empty ? { py: "Xiànzài shuō", en: "Speak now" } : { py: "Wǒ zài tīng", en: "I am listening…" }} reportable={false} />
              </div>
            )}
            {!listening && language === "zh" && (busy || checking || english) && (
              <div className="say-meaning" role="status">
                {busy || checking ? <><LoaderCircle size={18} className="spin" aria-hidden="true" /><Bi label={checking ? { py: "Mei zài tīng", en: "Mei is listening to it…" } : { py: "Zhèngzài zhǎo yìsi", en: "Finding the meaning…" }} reportable={false} /></> : <p>I said, {english}</p>}
              </div>
            )}
            {!listening && !empty && full && <Bi label={{ py: "Tài cháng le. Diǎn “Qīngkōng”", en: "Too long. Tap Clear to start a new sentence." }} reportable={false} />}
            {mayGoOn && !problem && <Bi className="say-small" label={{ py: "Diǎn màikèfēng, jìxù shuō", en: "Tap the microphone to continue." }} reportable={false} />}
            {!listening && !empty && (doubt || (!checked && !sure)) && <ToneFeedback feedback={MISHEARD} />}
            {checked && <ToneFeedback feedback={checked.toneFeedback} />}
            {meant && <ToneFeedback key={meant.round} feedback={compareSaid(heardPinyin, meant.said)} startOpen />}
            {!listening && !paused && !empty && !busy && language === "zh" && <div className="turn-actions"><WrongWordsButton disabled={checking} onClick={() => setAsking("typing")} /></div>}
            {checked && <span className="say-checked"><BadgeCheck size={18} aria-hidden="true" /><Bi label={{ py: "Mei jiǎnchá guo le", en: "Checked by Mei" }} reportable={false} /></span>}
            {language === "zh" && !empty && !checked && !doubt && <Bi className="say-small" label={{ py: "Zhè shì shǒujī cāi de", en: "It is the phone’s guess, so tones can differ." }} reportable={false} />}
            {!listening && !paused && finished?.saved === "yes" && <Link href="/history?tab=sayit" className="say-small say-saved"><Bi label={{ py: "Yǐ bǎocún zài Lìshǐ", en: "Saved in History" }} reportable={false} /></Link>}
            {!listening && !paused && finished?.saved === "full" && <Link href="/history?tab=sayit" className="say-small say-saved"><Bi label={{ py: "Lìshǐ mǎn le, zhè jù méi bǎocún", en: "History is full, so this one is not saved." }} reportable={false} /></Link>}
          </div>
        )}
        {doubt && <MisheardQuestion busy={checking} onYes={() => accept(doubt)} onAgain={microphone} />}
        {/* The one place for "Check with Mei". It is there only when the page has a recording of the sentence. */}
        {mayCheck && (
          <div className="say-check">
            <button type="button" className="button" disabled={checking || left <= 0 || tooLong} onClick={() => void check()}>{checking ? <LoaderCircle size={18} className="spin" aria-hidden="true" /> : <BadgeCheck size={18} aria-hidden="true" />}<Bi label={CHECK} reportable={false} /></button>
            <Bi className="say-small" label={left <= 0 ? { py: "Jīntiān de cìshù yòng wán le. Míngtiān zài lái", en: "No checks left today. Come back tomorrow." }
              : tooLong ? { py: "Zhè jù huà tài cháng le", en: `Too long to check. Say it in less than ${LIMITS.sayItCheckSeconds} seconds.` }
              : { py: `Gèng zhǔn yìdiǎn. Yòng yí cì, jīntiān hái yǒu ${left} cì`, en: `A little more accurate. Uses one Mei check. ${left} left today.` }} reportable={false} />
          </div>
        )}
        {!live.works && (
          <div className="app-quote" role="alert"><Bi label={{ py: "Zhège liúlǎnqì bù néng tīng nǐ shuōhuà. Qǐng yòng Chrome huò Safari", en: "This browser cannot listen to you. Please open the app in Chrome or Safari." }} reportable={false} /></div>
        )}
        {(problem === "blocked" || problem === "noMicrophone") && <MicProblem state={problem === "blocked" ? "blocked" : "error"} />}
        {problem === "offline" && <ErrorBox message="Network problem. Please try again." />}
        {/* This error comes from the browser, not from our server. Talk with Mei uses another way, so it still works. */}
        {problem === "network" && (
          <div className="app-quote form-stack" role="alert">
            <Bi label={{ py: "Shǒujī de tīnglì fúwù lián bú shàng. Zhè bú shì nǐ de wǎngluò wèntí. Zài shì yí cì, huòzhě gēn Mei shuōhuà", en: "The phone’s listening service could not be reached. This is not your internet. Try again, or use Talk with Mei." }} reportable={false} />
            <div className="form-actions">
              <button type="button" className="button primary" onClick={microphone}><RotateCcw size={18} aria-hidden="true" /><Bi label={{ py: "Zài shì yí cì", en: "Try again" }} reportable={false} /></button>
              <Link href="/mei" className="button"><Mic size={18} aria-hidden="true" /><Bi label={{ py: "Gēn Mei shuōhuà", en: "Talk with Mei" }} reportable={false} /></Link>
            </div>
          </div>
        )}
        {problem === "failed" && <ErrorBox message="The phone could not listen. Please try again." />}
        <ErrorBox message={error} />
        <VoiceProblem voice={voice} />
      </div>

      {asking === "typing" && <WrongWordsDialog heard={heardPinyin} onClose={() => setAsking(null)} onSend={(said) => { setAsking(null); setMeant((old) => ({ said, round: (old?.round ?? 0) + 1 })); }} />}
      {asking === "unknown" && (
        <Dialog centered title={{ py: "Méi zhǎodào yìsi", en: "Meaning not found" }} onClose={() => setAsking(null)}>
          <Bi label={mayCheck && left > 0 && !tooLong ? { py: "Qǐng ràng Mei jiǎnchá yíxià", en: "Meaning not found. Check with Mei." } : { py: "Qǐng zài shuō yí cì, màn yìdiǎn", en: "Meaning not found. Say the sentence again, a little slower." }} reportable={false} />
          <div className="app-dialog-actions">
            <button type="button" className="button" onClick={() => setAsking(null)}><Bi label={{ py: "Guānbì", en: "Close" }} align="center" reportable={false} /></button>
            {mayCheck && left > 0 && !tooLong && <button type="button" className="button primary" onClick={() => void check()}><Bi label={CHECK} align="center" reportable={false} /></button>}
          </div>
        </Dialog>
      )}

      {/* Always three buttons in the same three places: Clear, the microphone, and Pause, Done or Hear Mei. */}
      <div className="chat-bar">
        {worked < HINT_TIMES && !finished && live.works && <div className="say-hint"><Headphones size={18} aria-hidden="true" /><Bi className="say-small" label={{ py: "Dài ěrjī, zhǎo ānjìng de dìfang, zhǐ tīng nǐ de shēngyīn", en: "Use headphones and a quiet room, so only your voice is heard." }} reportable={false} /></div>}
        <div className="say-bar">
          <button type="button" className="button say-side" disabled={empty && !listening && !problem && !error} onClick={clear}><Eraser size={20} aria-hidden="true" /><Bi label={{ py: "Qīngkōng", en: "Clear" }} align="center" reportable={false} /></button>
          <div className="say-main">
            <button type="button" className="chat-mic" disabled={!live.works || (language === "zh" && !toWords) || live.phase === "closing" || checking} data-recording={live.phase === "on" ? "" : undefined} aria-label={main.en} onClick={microphone}>
              {listening ? (live.phase === "on" ? <Square size={28} aria-hidden="true" /> : <LoaderCircle size={28} className="spin" aria-hidden="true" />) : <Mic size={34} aria-hidden="true" />}
            </button>
            <Bi className="say-small" label={main} align="center" reportable={false} />
          </div>
          {listening ? (
            <button type="button" className="button say-side" disabled={live.phase !== "on"} onClick={live.pause}><Pause size={20} aria-hidden="true" /><Bi label={{ py: "Zàntíng", en: "Pause" }} align="center" reportable={false} /></button>
          ) : paused && !finished && !busy ? (
            <button type="button" className="button say-side" disabled={empty} onClick={() => { live.settle(); void finish(live.text); }}><Check size={20} aria-hidden="true" /><Bi label={{ py: "Wánchéng", en: "Done" }} align="center" reportable={false} /></button>
          ) : (
            <button type="button" className="button say-side" disabled={!speakable} aria-busy={voice.loading} onClick={() => speakable && void voice.play([sayVoice({ language, words: speakable.words, english: speakable.english })])}>
              {voice.loading ? <LoaderCircle size={20} className="spin" aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}<Bi label={T.hearMei} align="center" reportable={false} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
