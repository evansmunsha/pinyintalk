"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square, X } from "lucide-react";
import { AudioClip } from "@/components/AudioClip";
import { Bi, ErrorBox } from "@/components/Bi";
import { LiveWave } from "@/components/LiveWave";
import { MicProblem } from "@/components/MicProblem";
import type { Label } from "@/lib/ui-text";
import { MAX_RECORD_SECONDS, useRecorder } from "@/lib/useRecorder";

// Records an optional voice note of up to 15 seconds and plays it back before sending.
export function VoiceNoteInput({ onChange, onClose, help }: { onChange: (audio: Blob | null) => void; /** For a recorder that opens from a small button: called when the person closes it or removes the recording. */ onClose?: () => void; /** Other words above the button, for a recording that is not optional. */ help?: Label }) {
  const recorder = useRecorder();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const previewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  function onRecorded(audio: Blob | null) {
    setError("");
    if (!audio) {
      setError("The recording was empty. Try again.");
      onChange(null);
      return;
    }

    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const url = URL.createObjectURL(audio);
    previewUrlRef.current = url;
    setPreviewUrl(url);
    onChange(audio);
  }

  function clear() {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = null;
    setPreviewUrl(null);
    setError("");
    onChange(null);
  }

  async function toggleRecording() {
    if (recorder.state === "recording") {
      onRecorded(await recorder.stop());
      return;
    }
    clear();
    await recorder.start(onRecorded);
  }

  return (
    <div className="space-y-2 border border-stone-200 p-3" style={{ borderRadius: "8px" }}>
      <div className="flex items-start justify-between gap-2">
        <Bi
          label={help ?? { py: "Kěyǐ lù yí duàn yǔyīn, zuì duō shíwǔ miǎo", en: "You can add a voice note of up to 15 seconds." }}
          align="start"
          className="text-help text-stone-600"
        />
        {onClose && !previewUrl && recorder.state !== "recording" && (
          <button type="button" className="app-icon-button" aria-label="Close the recorder" title="Close" onClick={() => { clear(); onClose(); }}>
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={toggleRecording}
          className={`button${recorder.state === "recording" ? " danger" : ""}`}
        >
          {recorder.state === "recording" ? <Square size={16} aria-hidden="true" /> : <Mic size={16} aria-hidden="true" />}
          <Bi label={recorder.state === "recording" ? { py: "Tíngzhǐ", en: "Stop recording" } : { py: "Lùyīn", en: "Record voice note" }} reportable={false} />
        </button>
        {recorder.state === "recording" && (
          <span role="status" className="form-timer">{recorder.seconds}/{MAX_RECORD_SECONDS}</span>
        )}
        {previewUrl && (
          <button type="button" onClick={() => { clear(); onClose?.(); }} className="button danger">
            <Bi label={{ py: "Qīngchú", en: "Remove recording" }} reportable={false} />
          </button>
        )}
      </div>
      {recorder.state === "recording" && <LiveWave stream={recorder.stream} />}
      {previewUrl && <AudioClip src={previewUrl} label={{ py: "Tīng yíxià", en: "Preview voice note" }} />}
      <MicProblem state={recorder.state} />
      <ErrorBox message={error} />
    </div>
  );
}
