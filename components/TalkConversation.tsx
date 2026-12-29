"use client";

import { Mic, Snail, Square } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AudioClip } from "@/components/AudioClip";
import { ChatHead } from "@/components/ChatHead";
import { Help } from "@/components/Help";
import { LiveWave } from "@/components/LiveWave";
import { MeiThinking } from "@/components/MeiThinking";
import { MicProblem } from "@/components/MicProblem";
import { VoiceWave } from "@/components/VoiceWave";
import { Bi, ErrorBox } from "@/components/Bi";
import { Thread, type TurnDTO } from "@/components/Thread";
import type { ToneFeedback } from "@/lib/tone-analysis";
import { useChatScroll } from "@/lib/useChatScroll";
import { useMeiVoice, voiceArrived, type Part } from "@/lib/useMeiVoice";
import { useRecorder } from "@/lib/useRecorder";
import { T, recording, type Label } from "@/lib/ui-text";

type TalkResponse = {
  heard: { pinyin: string; english: string };
  reply: { pinyin: string; speech?: string; english: string };
  toneFeedback: ToneFeedback;
  turnId?: string;
  conversationId?: string;
  createdAt?: string;
  remaining?: number;
  saveFailed?: boolean;
};

// Voice conversation with Mei. Every turn is saved (recording, what Mei heard, her reply and both reply clips).
export function TalkConversation({
  head,
  initialTurns,
  initialConversationId,
  remainingStart,
  englishAfter,
}: {
  /** The title and the tabs. They share one slim row with New conversation. */
  head: ReactNode;
  initialTurns: TurnDTO[];
  initialConversationId: string | null;
  remainingStart: number;
  englishAfter: boolean;
}) {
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
  const listRef = useRef<HTMLDivElement>(null);
  const lastReply = useRef<{ pinyin: string; speech?: string; english: string; turnId?: string } | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  useChatScroll(listRef, turns.length, `${busy}|${error}`);

  const status: "ready" | "recording" | "preview" | "thinking" | "speaking" =
    rec.state === "recording" ? "recording" : busy ? "thinking" : voice.speaking ? "speaking" : preview ? "preview" : "ready";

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
  }

  // Empties the page for a new conversation. The old one stays in History.
  function startNew() {
    clearPreview();
    voice.stop();
    lastReply.current = null;
    setTurns([]);
    setConversationId(null);
    setUnsaved(false);
    setError("");
  }

  async function toggle() {
    if (busy) return;
    if (rec.state === "recording") return onRecorded(await rec.stop());
    clearPreview();
    await rec.start(onRecorded);
  }

  async function send() {
    if (!preview) return;
    const blob = preview;
    setBusy(true);
    setError("");
    try {
      const history = turns.slice(-3).flatMap((t) => [
        { role: "user" as const, text: t.heardPinyin },
        { role: "model" as const, text: `${t.replyPinyin} (${t.replyEnglish})` },
      ]);
      const form = new FormData();
      form.append("audio", blob, "speech.wav");
      form.append("history", JSON.stringify(history));
      form.append("save", "1");
      if (conversationId) form.append("conversationId", conversationId);

      const res = await fetch("/api/voice/listen", { method: "POST", body: form });
      const data = (await res.json()) as TalkResponse & { error?: string; detail?: string };
      if (!res.ok) throw new Error([data.error ?? "Could not understand the recording", data.detail].filter(Boolean).join(" — "));

      const id = data.turnId ?? `unsaved-${Date.now()}`;
      if (data.conversationId && data.conversationId !== conversationId) {
        setConversationId(data.conversationId);
        window.history.replaceState(null, "", `/mei?c=${data.conversationId}`);
      }
      if (typeof data.remaining === "number") setRemaining(data.remaining);
      setUnsaved(!data.turnId);
      lastReply.current = { ...data.reply, turnId: data.turnId };
      setTurns((t) => [
        ...t,
        {
          id,
          createdAt: data.createdAt ?? new Date().toISOString(),
          heardPinyin: data.heard.pinyin,
          heardEnglish: data.heard.english,
          toneFeedback: data.toneFeedback,
          replyPinyin: data.reply.pinyin,
          replyEnglish: data.reply.english,
          hasLearner: !!data.turnId,
          hasZh: false,
          hasEn: false,
          voiceComing: !!data.turnId,
        },
      ]);
      clearPreview();
      setBusy(false);

      // The server saves each clip to this turn while it is generated.
      const turnId = data.turnId;
      const parts: Part[] = [{ text: data.reply.pinyin, lang: "zh", speechText: data.reply.speech, turnId }];
      if (englishAfter) parts.push({ text: data.reply.english, lang: "en", turnId });
      void voice.play(parts);
      // The words are already there. The Replay button works as soon as the voice is saved.
      if (turnId) {
        const [zh, en = false] = await Promise.all(parts.map(voiceArrived));
        setTurns((t) => t.map((x) => (x.id === turnId ? { ...x, hasZh: zh, hasEn: en, voiceComing: false } : x)));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  function slowReplay() {
    if (lastReply.current) {
      voice.play([{
        text: lastReply.current.pinyin,
        lang: "zh",
        speechText: lastReply.current.speech,
        turnId: lastReply.current.turnId,
      }], true);
    }
  }

  return (
    <div className="chat-body">
      <ChatHead remaining={remaining} newHref="/mei" onNew={startNew}>{head}</ChatHead>

      <div ref={listRef} className="chat-list thin-scroll">
        {turns.length === 0 && !busy && (
          <div className="chat-empty">
            <Bi label={T.startTalking} />
            <Help label={{ py: "Diǎn màikèfēng, shuō “Nǐ hǎo”", en: "Tap the microphone and say “Nǐ hǎo”." }} />
          </div>
        )}
        <Thread turns={turns} />
        {/* While Mei thinks: the own recording, and under it the place where her answer comes. */}
        {busy && previewUrl && <div className="chat-bubble chat-bubble--mine"><AudioClip src={previewUrl} label={T.you} /></div>}
        {busy && <MeiThinking />}
        {turns.length > 0 && !busy && (
          <button type="button" onClick={slowReplay} className="button self-start"><Snail size={16} aria-hidden="true" /><Bi label={{ py: "Màn màn de zài tīng", en: "Hear Mei again, slowly" }} /></button>
        )}
        {unsaved && <div className="app-quote" role="status"><Bi label={T.saveFailed} align="start" /></div>}
        <ErrorBox message={error} />
        <MicProblem state={rec.state} />
        {voice.fallbackUsed && <div className="app-quote" role="status"><Bi label={T.voiceFallback} align="start" /></div>}
      </div>

      {/* The bar at the bottom. It is always visible. */}
      <div className="chat-bar">
        {preview && previewUrl && status === "preview" ? (
          <div className="form-stack">
            <AudioClip src={previewUrl} label={T.previewTitle} />
            <div className="button-row">
              <button type="button" onClick={clearPreview} className="button"><Bi label={T.reRecord} /></button>
              <button type="button" onClick={send} className="button primary"><Bi label={T.send} /></button>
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
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
