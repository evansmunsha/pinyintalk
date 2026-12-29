"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Reply } from "lucide-react";
import { Bi, ErrorBox } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { DialogButtons } from "@/components/DialogButtons";
import { Help } from "@/components/Help";
import { ToneTextInput } from "@/components/ToneTextInput";
import { VoiceNoteInput } from "@/components/VoiceNoteInput";
import { HELP } from "@/lib/ui-text";
import { showToast } from "@/lib/toast";
import { useBrowserDraft } from "@/lib/useBrowserDraft";

const REPLY = { py: "Huífù", en: "Reply" };

// The Reply button on a post. The reply form opens in a popup, so the feed stays short.
// It is only drawn for people who may reply (see lib/reply-permission.ts); the server checks again.
export function ReplyButton({ questionId }: { questionId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [examplePinyin, setExamplePinyin] = useState("");
  const [voiceNote, setVoiceNote] = useState<Blob | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const fieldId = useId();
  // The words stay in this browser until the reply is sent. A voice note cannot be kept.
  const draft = useBrowserDraft(`reply-${questionId}`, { text, examplePinyin }, (old) => { setText(old.text); setExamplePinyin(old.examplePinyin); });

  // Sends the reply. If it fails, the typed words stay in the popup.
  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    start(async () => {
      try {
        const form = new FormData();
        form.append("text", text);
        form.append("examplePinyin", examplePinyin);
        if (voiceNote) form.append("audio", voiceNote, "voice-note.wav");
        const response = await fetch(`/api/community/questions/${questionId}/responses`, { method: "POST", body: form });
        const result = (await response.json().catch(() => ({}))) as { error?: string };
        if (!response.ok) return setError(result.error ?? "Could not post your reply.");
        setText("");
        setExamplePinyin("");
        setVoiceNote(null);
        setOpen(false);
        showToast({ type: "success", py: "Huífù yǐ fābiǎo", en: "Reply posted" });
        router.refresh();
      } catch {
        setError("Network problem. Please try again.");
      }
    });
  }

  return (
    <>
      <button type="button" className="button" onClick={() => setOpen(true)}>
        <Reply size={16} aria-hidden="true" />
        <Bi label={REPLY} reportable={false} />
      </button>
      {open && (
        <Dialog title={REPLY} onClose={() => setOpen(false)} busy={pending}>
          <form onSubmit={submit}>
            <div className="app-dialog-field">
              <label htmlFor={`${fieldId}-text`}><Bi label={{ py: "Nǐ de huífù", en: "Your reply" }} reportable={false} /></label>
              <ToneTextInput as="textarea" value={text} onChange={setText} inputProps={{ id: `${fieldId}-text`, rows: 3, minLength: 3, maxLength: 1000, required: true }} />
            </div>
            <div className="app-dialog-field">
              <label htmlFor={`${fieldId}-example`}><Bi label={{ py: "Pīnyīn lìzi (kě xuǎn)", en: "Pinyin example (optional)" }} reportable={false} /></label>
              <ToneTextInput value={examplePinyin} onChange={setExamplePinyin} inputProps={{ id: `${fieldId}-example`, maxLength: 240 }} />
            </div>
            {draft.restored && <Help label={HELP.draftBack} />}
            <VoiceNoteInput onChange={setVoiceNote} />
            <ErrorBox message={error} />
            <DialogButtons pending={pending} label={{ py: "Fābiǎo huífù", en: "Post reply" }} onCancel={() => setOpen(false)} />
          </form>
        </Dialog>
      )}
    </>
  );
}
