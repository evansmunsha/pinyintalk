"use client";

import { Mic, Snail, Square } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AudioClip } from "@/components/AudioClip";
import { ChatHead } from "@/components/ChatHead";
import { Help } from "@/components/Help";
import { useMadeHere } from "@/components/KeepChat";
import { LiveWave } from "@/components/LiveWave";
import { MeiThinking } from "@/components/MeiThinking";
import { MisheardQuestion } from "@/components/MisheardQuestion";
import { firstSaveOfVisit, SavedInHistory } from "@/components/SavedInHistory";
import { MicProblem } from "@/components/MicProblem";
import { SeePlans } from "@/components/SeePlans";
import { VoiceProblem } from "@/components/VoiceProblem";
import { VoiceWave } from "@/components/VoiceWave";
import { Bi, ErrorBox } from "@/components/Bi";
import { LearnerWords, Thread, WrongWordsButton, type TurnDTO } from "@/components/Thread";
import { WrongWordsDialog } from "@/components/WrongWordsDialog";
import { LIMITS } from "@/lib/config";
import type { ToneFeedback } from "@/lib/tone-analysis";
import { useChatScroll } from "@/lib/useChatScroll";
import { useMeiVoice, voiceArrived } from "@/lib/useMeiVoice";
import { meiParts } from "@/lib/voice-parts";
import { useRecorder } from "@/lib/useRecorder";
import { T, recording, type Label } from "@/lib/ui-text";

type TalkResponse = {
  heard: { pinyin: string; english: string };
  /** Null when Mei is not sure what was said. Then she waits for the learner. */
  reply: { pinyin: string; speech?: string; english: string } | null;
  toneFeedback: ToneFeedback;
  turnId?: string;
  conversationId?: string;
  createdAt?: string;
  remaining?: number;
  saveFailed?: boolean;
};

// What the learner says they said: "Yes", or the words they typed. "turn" is the saved message these words belong to.
type Said = { pinyin: string; english?: string; typed: boolean; turn?: TurnDTO };

// Voice conversation with Mei. Every turn is saved (recording, what Mei heard, her reply and both reply clips).
export function TalkConversation({
  head,
  tip,
  initialTurns,
  initialConversationId,
  remainingStart,
  seePlans = false,
  englishAfter,
}: {
  /** The title and the tabs. They share one slim row with New conversation. */
  head: ReactNode;
  /** A small card on the empty page, for example a video. */
  tip?: ReactNode;
  initialTurns: TurnDTO[];
  initialConversationId: string | null;
  remainingStart: number;
  /** At the daily limit, also show the link "See plans". False while plans are off. */
  seePlans?: boolean;
  englishAfter: boolean;
}) {
  const madeHere = useMadeHere();
  const rec = useRecorder();
  const voice = useMeiVoice();
  const [turns, setTurns] = useState(initialTurns);
  const [conversationId, setConversationId] = useState(initialConversationId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [remaining, setRemaining] = useState(remainingStart);
  const [preview, setPreview] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [unsaved, setUnsaved] = useState(false);
  // "Saved in History", once in a visit.
  const [tellSaved, setTellSaved] = useState(false);
  // Words Mei is not sure about. Their recording is still in "preview".
  const [doubt, setDoubt] = useState<{ pinyin: string; english: string } | null>(null);
  // The popup "That is not what I said": for the words Mei is not sure about, or for a saved message.
  const [wrong, setWrong] = useState<TurnDTO | "doubt" | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const lastReply = useRef<{ pinyin: string; speech?: string; english: string; turnId?: string; follow?: string } | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  useChatScroll(listRef, turns.length, `${busy}|${error}|${!!doubt}`);

  const status: "ready" | "recording" | "preview" | "thinking" | "speaking" =
    rec.state === "recording" ? "recording" : busy ? "thinking" : voice.speaking ? "speaking" : preview && !doubt ? "preview" : "ready";

  const label: Label =
    status === "recording" ? recording(rec.seconds) : status === "thinking" ? T.thinking : status === "speaking" ? T.speaking : status === "preview" ? T.previewTitle : T.tapToTalk;

  function onRecorded(blob: Blob | null) {
    if (!blob) return setError("The recording was empty or could not be read. Speak for 2+ seconds, then tap to stop.");
    setError("");
    const url = URL.createObjectURL(blob);
    previewUrlRef.current = url;
    setPreview(blob);
    setPreviewUrl(url);
  }

  function clearPreview() {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = null;
    setPreviewUrl(null);
    setPreview(null);
    setDoubt(null);
  }

  // Empties the page for a new conversation. The old one stays in History.
  function startNew() {
    clearPreview();
    voice.stop();
    lastReply.current = null;
    madeHere(null);
    setTurns([]);
    setConversationId(null);
    setTellSaved(false);
    setWrong(null);
    setUnsaved(false);
    setError("");
  }

  async function toggle() {
    if (busy) return;
    if (rec.state === "recording") return onRecorded(await rec.stop());
    clearPreview();
    setError("");
    // Mei is silent first. Otherwise the microphone hears her too.
    voice.stop();
    await rec.start(onRecorded);
  }

  // Sends the recording. With "said" Mei does not listen again: she answers these words.
  async function send(said?: Said) {
    const old = said?.turn;
    const blob = preview;
    if (busy || (!blob && !old)) return;
    voice.stop();
    setWrong(null);
    setBusy(true);
    setError("");
    try {
      // Only what was said before this message. Wrong words that are corrected now are not in it.
      const before = old ? turns.slice(0, turns.findIndex((t) => t.id === old.id)) : turns;
      const history = before.slice(-3).flatMap((t) => [
        { role: "user" as const, text: t.heardPinyin },
        { role: "model" as const, text: `${t.replyPinyin} (${t.replyEnglish})` },
      ]);
      const form = new FormData();
      if (old) form.append("turnId", old.id);
      else if (blob) form.append("audio", blob, "speech.wav");
      if (said) form.append("said", said.pinyin);
      if (said?.english) form.append("saidEnglish", said.english);
      form.append("history", JSON.stringify(history));
      form.append("save", "1");
      if (conversationId) form.append("conversationId", conversationId);

      const res = await fetch("/api/voice/listen", { method: "POST", body: form });
      const data = (await res.json()) as TalkResponse & { error?: string; detail?: string };
      if (!res.ok) throw new Error([data.error ?? "Could not understand the recording", data.detail].filter(Boolean).join(" — "));

      if (typeof data.remaining === "number") setRemaining(data.remaining);
      const reply = data.reply;
      if (!reply) return setDoubt(data.heard);

      const id = data.turnId ?? `unsaved-${Date.now()}`;
      if (data.conversationId && data.conversationId !== conversationId) {
        if (!conversationId) madeHere(data.conversationId);
        setConversationId(data.conversationId);
        window.history.replaceState(null, "", `/mei?c=${data.conversationId}`);
      }
      setUnsaved(!data.turnId);
      if (data.turnId && firstSaveOfVisit()) setTellSaved(true);
      lastReply.current = { ...reply, turnId: data.turnId, follow: `turn:${id}` };
      const turn: TurnDTO = {
        id,
        createdAt: data.createdAt ?? new Date().toISOString(),
        heardPinyin: data.heard.pinyin,
        heardEnglish: data.heard.english,
        // Typed words have no tone check. After "Yes" the line says "May be misheard" and gives no score.
        toneFeedback: said?.typed ? undefined : data.toneFeedback,
        replyPinyin: reply.pinyin,
        replyEnglish: reply.english,
        hasLearner: !!data.turnId,
        hasZh: false,
        hasEn: false,
        voiceComing: !!data.turnId,
        version: old ? (old.version ?? 0) + 1 : 0,
      };
      setTurns((t) => (old ? t.map((x) => (x.id === old.id ? turn : x)) : [...t, turn]));
      if (!old) clearPreview();
      setBusy(false);

      // The server saves each clip to this turn while it is generated.
      const turnId = data.turnId;
      const parts = meiParts(reply, englishAfter, turnId, `turn:${id}`);
      void voice.play(parts);
      // The words are already there. The Replay button works as soon as the voice is saved.
      if (turnId) {
        const [zh, en = false] = await Promise.all(parts.map(voiceArrived));
        setTurns((t) => t.map((x) => (x.id === turnId && x.version === turn.version ? { ...x, hasZh: zh, hasEn: en, voiceComing: false } : x)));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  // Only the Chinese, on purpose: this button is for hearing the tones slowly.
  function slowReplay() {
    if (lastReply.current) {
      voice.play([{
        text: lastReply.current.pinyin,
        lang: "zh",
        speechText: lastReply.current.speech,
        turnId: lastReply.current.turnId,
        follow: lastReply.current.follow,
      }], true);
    }
  }

  return (
    <div className="chat-body">
      <ChatHead remaining={remaining} newHref="/mei" onNew={startNew}>{head}</ChatHead>

      <div ref={listRef} className="chat-list thin-scroll">
        {turns.length === 0 && !busy && !doubt && (
          <div className="chat-empty">
            <Bi label={T.startTalking} />
            <Help label={{ py: "Diǎn màikèfēng, shuō “Nǐ hǎo”", en: "Tap the microphone and say “Nǐ hǎo”." }} />
            {tip}
          </div>
        )}
        <Thread turns={turns} englishAfter={englishAfter} busy={busy || status === "recording"} onWrongWords={setWrong} />
        {/* While Mei thinks: the own recording, and under it the place where her answer comes. */}
        {busy && previewUrl && !doubt && <div className="chat-bubble chat-bubble--mine"><AudioClip src={previewUrl} label={T.you} /></div>}
        {/* Mei is not sure: she asks, and answers only after "Yes" or after the learner typed the words. */}
        {doubt && previewUrl && (
          <>
            <div className="chat-bubble chat-bubble--mine">
              <AudioClip src={previewUrl} label={T.you} />
              <LearnerWords pinyin={doubt.pinyin} english={doubt.english} />
            </div>
            <div className="turn-actions"><WrongWordsButton disabled={busy} onClick={() => setWrong("doubt")} /></div>
            <MisheardQuestion busy={busy} onYes={() => void send({ ...doubt, typed: false })} onAgain={() => void toggle()} />
          </>
        )}
        {busy && <MeiThinking />}
        {/* Only for an answer of this visit: the page does not know the hidden text of an older one. */}
        {turns.at(-1)?.voiceComing !== undefined && !busy && !doubt && (
          <button type="button" onClick={slowReplay} className="button self-start"><Snail size={16} aria-hidden="true" /><Bi label={{ py: "Màn màn de zài tīng", en: "Hear Mei again, slowly" }} reportable={false} /></button>
        )}
        {tellSaved && <SavedInHistory />}
        {unsaved && <div className="app-quote" role="status"><Bi label={T.saveFailed} align="start" /></div>}
        <ErrorBox message={error} />
        <MicProblem state={rec.state} />
        <VoiceProblem voice={voice} talking />
      </div>
      {wrong && <WrongWordsDialog max={LIMITS.saidLetters} heard={wrong === "doubt" ? doubt?.pinyin ?? "" : wrong.heardPinyin} onClose={() => setWrong(null)} onSend={(pinyin) => void send({ pinyin, typed: true, turn: wrong === "doubt" ? undefined : wrong })} />}

      {/* The bar at the bottom. It is always visible. */}
      <div className="chat-bar">
        {preview && previewUrl && status === "preview" ? (
          <div className="form-stack">
            <AudioClip src={previewUrl} label={T.previewTitle} />
            <div className="button-row">
              <button type="button" onClick={clearPreview} className="button"><Bi label={T.reRecord} reportable={false} /></button>
              <button type="button" onClick={() => void send()} className="button primary"><Bi label={T.send} reportable={false} /></button>
            </div>
          </div>
        ) : (
          <>
            {/* The wave sits beside the microphone, so the bar keeps its height and the messages do not move. */}
            <div className="chat-mic-row">
              <div className="chat-mic-wave">
                {status === "recording" && <LiveWave stream={rec.stream} />}
                {status === "speaking" && <VoiceWave voice={voice} />}
              </div>
              <button type="button" onClick={toggle} disabled={busy || remaining <= 0} aria-label={status === "recording" ? "Stop recording" : "Tap to talk"} className="chat-mic" data-recording={status === "recording" ? "" : undefined}>
                {status === "recording" ? <Square size={28} aria-hidden="true" /> : <Mic size={34} aria-hidden="true" />}
              </button>
              <div role="status" aria-live="polite">
                <Bi label={remaining <= 0 && status === "ready" ? { py: "Míngtiān zài lái", en: "No messages left today. Come back tomorrow." } : label} align="start" />
                {seePlans && remaining <= 0 && status === "ready" && <SeePlans />}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
