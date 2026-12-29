"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { giveBackNativeBadgeAction } from "@/app/actions/community-roles";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { CheckField } from "@/components/FormParts";
import { Help } from "@/components/Help";
import { VoiceNoteInput } from "@/components/VoiceNoteInput";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { useBrowserDraft } from "@/lib/useBrowserDraft";

const REMOVE = { py: "Qùdiào biāozhì", en: "Remove my badge" };

// The Native speaker part under Settings, Profile. Ticking the box opens a request with a short voice note.
// The badge shows only after the admin approves it.
export function NativeSpeakerRequest({ step, message, until }: { step: "ask" | "waiting" | "wait" | "badge"; /** The admin's words after a no. */ message: string | null; until: string | null }) {
  const router = useRouter();
  const [ticked, setTicked] = useState(false);
  const [voiceNote, setVoiceNote] = useState<Blob | null>(null);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  // This form has no text. Only the tick stays in this browser, a recording cannot be kept.
  useBrowserDraft("native-speaker", { ticked }, (old) => setTicked(old.ticked));

  // Sends the voice note to the admin.
  function send() {
    if (!voiceNote) return setError("Please record a short voice note first.");
    setError("");
    start(async () => {
      try {
        const form = new FormData();
        form.append("audio", voiceNote, "voice-note.wav");
        const response = await fetch("/api/native-speaker", { method: "POST", body: form });
        const result = (await response.json().catch(() => ({}))) as { error?: string };
        if (!response.ok) return setError(result.error ?? "Your request could not be sent. Please try again.");
        setTicked(false);
        setVoiceNote(null);
        showToast({ type: "success", py: "Yǐ fāsòng", en: "Sent to the admin" });
        router.refresh();
      } catch {
        setError("Network problem. Please try again.");
      }
    });
  }

  // Takes the person's own badge away after they confirm.
  function giveBack() {
    setAsking(false);
    setError("");
    start(async () => {
      const result = await orNetworkError(giveBackNativeBadgeAction());
      if (!result.ok) return setError(result.error);
      router.refresh();
    });
  }

  return (
    <div className="form-stack mt-3">
      {step === "badge" && <button type="button" className="button" disabled={pending} onClick={() => setAsking(true)}><Bi label={REMOVE} reportable={false} /></button>}
      {step === "waiting" && (
        <div role="status">
          <Bi label={{ py: "Děngdài guǎnlǐyuán", en: "Waiting for the admin" }} reportable={false} />
          <Help label={{ py: "Nǐ xiān yòng nǐ de shuǐpíng biāozhì", en: "You keep your level badge until then." }} />
        </div>
      )}
      {message && (
        <div className="form-stack">
          <Bi label={{ py: "Shàng cì méiyǒu tōngguò", en: "Your last request was not approved" }} reportable={false} />
          <p className="app-quote">{message}</p>
        </div>
      )}
      {step === "wait" && <Help label={{ py: "Yǐhòu kěyǐ zài shēnqǐng", en: `You can ask again after ${until}.` }} />}
      {step === "ask" && (
        <>
          <CheckField checked={ticked} onChange={(on) => { setTicked(on); setVoiceNote(null); setError(""); }}>
            <Bi label={{ py: "Wǒ shì Hànyǔ mǔyǔ zhě", en: "I am a native Mandarin speaker" }} reportable={false} />
          </CheckField>
          {ticked && (
            <>
              <VoiceNoteInput help={{ py: "Qǐng yòng Pǔtōnghuà jièshào nǐ zìjǐ", en: "Say a few words about yourself in Mandarin. Only the admin hears it." }} onChange={(audio) => { setVoiceNote(audio); setError(""); }} />
              <button type="button" className="button primary" disabled={pending || !voiceNote} onClick={send}>
                <Bi label={pending ? { py: "Zhèngzài fāsòng", en: "Sending…" } : { py: "Shēnqǐng biāozhì", en: "Ask for the badge" }} reportable={false} />
              </button>
            </>
          )}
        </>
      )}
      <ErrorBox message={error} />
      {asking && (
        <ConfirmDialog title={REMOVE} message={{ py: "Yào qùdiào mǔyǔ zhě biāozhì ma?", en: "Your level badge will show again. To get this badge back, you need to ask the admin." }} confirmLabel={REMOVE} danger onCancel={() => setAsking(false)} onConfirm={giveBack} />
      )}
    </div>
  );
}
