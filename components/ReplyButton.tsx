"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Reply } from "lucide-react";
import { addVideoCommentAction } from "@/app/actions/teaching-videos";
import { Bi, ErrorBox } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { DialogButtons } from "@/components/DialogButtons";
import { Help } from "@/components/Help";
import { ReplyQuote } from "@/components/ReplyQuote";
import { ToneTextInput } from "@/components/ToneTextInput";
import { VoiceNoteInput } from "@/components/VoiceNoteInput";
import { HELP } from "@/lib/ui-text";
import type { Quote } from "@/lib/reply-quote";
import { orNetworkError } from "@/lib/safe-action";
import { COMMENT_MAX } from "@/lib/teaching-video-rules";
import { showToast } from "@/lib/toast";
import { useBrowserDraft } from "@/lib/useBrowserDraft";

const REPLY = { py: "Huífù", en: "Reply" };
const COMMENT = { py: "Xiě pínglùn", en: "Write a comment" };

// The Reply button on a post, or on a comment or reply ("to"). With "videoId" it writes under a teaching video. The reply form opens in a popup, so the feed stays short.
// The popup shows the quote of the message that is answered.
// It is only drawn for people who may reply (see lib/reply-permission.ts); the server checks again.
export function ReplyButton({ questionId = "", videoId, to }: { questionId?: string; videoId?: string; /** The comment or reply that is answered. */ to?: Quote }) {
  const router = useRouter();
  const title = videoId && !to ? COMMENT : REPLY;
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [examplePinyin, setExamplePinyin] = useState("");
  const [voiceNote, setVoiceNote] = useState<Blob | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const fieldId = useId();
  // The words stay in this browser until the reply is sent. A voice note cannot be kept.
  const draft = useBrowserDraft(`reply-${videoId ? `${videoId}-${to?.id ?? "new"}` : to ? `${questionId}-${to.id}` : questionId}`, { text, examplePinyin }, (old) => { setText(old.text); setExamplePinyin(old.examplePinyin); });

  // Sends the reply. If it fails, the typed words stay in the popup.
  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    start(async () => {
      if (videoId) {
        const result = await orNetworkError(addVideoCommentAction(videoId, text, to?.id ?? null));
        if (!result.ok) return setError(result.error);
        setText("");
        setOpen(false);
        showToast({ type: "success", py: "Yǐ fābiǎo", en: title === COMMENT ? "Comment posted" : "Reply posted" });
        return router.refresh();
      }
      try {
        const form = new FormData();
        form.append("text", text);
        form.append("examplePinyin", examplePinyin);
        if (to) form.append("replyToId", to.id);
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
        <Bi label={title} reportable={false} />
      </button>
      {open && (
        <Dialog title={title} onClose={() => setOpen(false)} busy={pending}>
          <form onSubmit={submit}>
            {to && <ReplyQuote quote={to} still />}
            <div className="app-dialog-field">
              <label htmlFor={`${fieldId}-text`}><Bi label={title === COMMENT ? { py: "Nǐ de pínglùn", en: "Your comment" } : { py: "Nǐ de huífù", en: "Your reply" }} reportable={false} /></label>
              <ToneTextInput as="textarea" value={text} onChange={setText} inputProps={{ id: `${fieldId}-text`, rows: 3, minLength: videoId ? 2 : 3, maxLength: videoId ? COMMENT_MAX : 1000, required: true }} />
            </div>
            {!videoId && <div className="app-dialog-field">
              <label htmlFor={`${fieldId}-example`}><Bi label={{ py: "Pīnyīn lìzi (kě xuǎn)", en: "Pinyin example (optional)" }} reportable={false} /></label>
              <ToneTextInput value={examplePinyin} onChange={setExamplePinyin} inputProps={{ id: `${fieldId}-example`, maxLength: 240 }} />
            </div>}
            {draft.restored && <Help label={HELP.draftBack} />}
            {!videoId && <VoiceNoteInput onChange={setVoiceNote} />}
            <ErrorBox message={error} />
            <DialogButtons pending={pending} label={title === COMMENT ? { py: "Fābiǎo pínglùn", en: "Post comment" } : { py: "Fābiǎo huífù", en: "Post reply" }} onCancel={() => setOpen(false)} />
          </form>
        </Dialog>
      )}
    </>
  );
}
