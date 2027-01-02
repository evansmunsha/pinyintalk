"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Send, Square, Trash2 } from "lucide-react";
import { AudioClip } from "@/components/AudioClip";
import { Bi, ErrorBox } from "@/components/Bi";
import { LiveWave } from "@/components/LiveWave";
import { MicProblem } from "@/components/MicProblem";
import { stopSound } from "@/lib/player";
import { T } from "@/lib/ui-text";
import { useRecorder } from "@/lib/useRecorder";
import { VOICE_MESSAGE_SECONDS } from "@/lib/voice-message";

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

// Voice messages in a private chat. "children" is the box to write, with its Send button. The microphone sits next to it.
// Tap: it records, with the moving wave. Tap again: listen, then Send or Delete. Nothing is recorded before the first tap,
// and the microphone is let go as soon as the recording stops.
export function VoiceMessageBox({ recipientId, onSent, children }: { recipientId: string; onSent: () => void; children: React.ReactNode }) {
  const recorder = useRecorder(VOICE_MESSAGE_SECONDS);
  const [clip, setClip] = useState<{ blob: Blob; url: string } | null>(null);
  const [starting, setStarting] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const recording = recorder.state === "recording";

  // Gives the memory of the recording back when it is sent, deleted, or the page closes.
  const url = useRef<string | null>(null);
  const forget = () => { if (url.current) URL.revokeObjectURL(url.current); url.current = null; };
  useEffect(() => forget, []);

  function recorded(blob: Blob | null) {
    if (!blob) return setError("The recording was empty. Try again.");
    forget();
    url.current = URL.createObjectURL(blob);
    setClip({ blob, url: url.current });
  }

  async function record() {
    setError("");
    // Mei or another voice message must not be in the recording.
    stopSound();
    setStarting(true);
    await recorder.start(recorded);
    setStarting(false);
  }

  function remove() {
    stopSound();
    forget();
    setClip(null);
    setError("");
  }

  async function send() {
    if (!clip || sending) return;
    setSending(true);
    setError("");
    try {
      const form = new FormData();
      form.set("recipientId", recipientId);
      form.set("audio", new File([clip.blob], "voice.wav", { type: "audio/wav" }));
      const response = await fetch("/api/community/messages/voice", { method: "POST", body: form });
      if (response.ok) {
        remove();
        onSent();
      } else {
        const body = await response.json().catch(() => ({}));
        setError(body.error ?? "The recording could not be sent. Please try again.");
      }
    } catch {
      // The recording stays here, so the person can tap Send again.
      setError("Network problem. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="form-stack">
      <ErrorBox message={error} />
      <MicProblem state={recorder.state} />
      {clip ? (
        <>
          <AudioClip src={clip.url} seconds={Math.max(1, Math.round((clip.blob.size - 44) / 32_000))} label={{ py: "Tīng yíxià", en: "Listen first" }} />
          <div className="button-row">
            <button type="button" onClick={remove} disabled={sending} className="button danger"><Trash2 size={16} aria-hidden="true" /><Bi label={{ py: "Shānchú", en: "Delete" }} reportable={false} /></button>
            <button type="button" onClick={send} disabled={sending} aria-busy={sending} className="button primary"><Send size={16} aria-hidden="true" /><Bi label={sending ? { py: "Zhèngzài fāsòng", en: "Sending" } : T.send} reportable={false} /></button>
          </div>
        </>
      ) : recording ? (
        <div className="voice-message-row">
          <LiveWave stream={recorder.stream} />
          <span role="status" className="form-timer">{clock(recorder.seconds)} / {clock(VOICE_MESSAGE_SECONDS)}</span>
          <button type="button" onClick={async () => recorded(await recorder.stop())} aria-label="Stop recording" title="Stop recording" className="chat-mic chat-mic--small" data-recording=""><Square size={18} aria-hidden="true" /></button>
        </div>
      ) : (
        <div className="voice-message-row">
          {children}
          <button type="button" onClick={record} disabled={starting} aria-busy={starting} aria-label="Record a voice message" title="Record a voice message" className="chat-mic chat-mic--small"><Mic size={20} aria-hidden="true" /></button>
        </div>
      )}
    </div>
  );
}
