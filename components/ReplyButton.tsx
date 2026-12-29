"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Reply } from "lucide-react";
import { addVideoCommentAction } from "@/app/actions/teaching-videos";
import { Bi, ErrorBox } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { DialogButtons } from "@/components/DialogButtons";
import { Help } from "@/components/Help";
import { ToneTextInput } from "@/components/ToneTextInput";
import { VoiceNoteInput } from "@/components/VoiceNoteInput";
import { HELP } from "@/lib/ui-text";
import { orNetworkError } from "@/lib/safe-action";
import { COMMENT_MAX } from "@/lib/teaching-video-rules";
import { showToast } from "@/lib/toast";
import { useBrowserDraft } from "@/lib/useBrowserDraft";

const REPLY = { py: "Huífù", en: "Reply" };
const COMMENT = { py: "Xiě pínglùn", en: "Write a comment" };

// The Reply button on a post. With "video" it writes a comment under a teaching video, or an answer to a comment (parentId). The reply form opens in a popup, so the feed stays short.
// It is only drawn for people who may reply (see lib/reply-permission.ts); the server checks again.
export function ReplyButton({ questionId = "", video }: { questionId?: string; video?: { videoId: string; parentId: string | null; /** The name of the person who gets the answer. */ to?: string } }) {
  const router = useRouter();
  const title = video && !video.parentId ? COMMENT : REPLY;
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [examplePinyin, setExamplePinyin] = useState("");
  const [voiceNote, setVoiceNote] = useState<Blob | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const fieldId = useId();
  // The words stay in this browser until the reply is sent. A voice note cannot be kept.
  const draft = useBrowserDraft(`reply-${video ? `${video.videoId}-${video.parentId ?? "new"}` : questionId}`, { text, examplePinyin }, (old) => { setText(old.text); setExamplePinyin(old.examplePinyin); });

  // Sends the reply. If it fails, the typed words stay in the popup.
  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    start(async () => {
      if (video) {
        const result = await orNetworkError(addVideoCommentAction(video.videoId, text, video.parentId));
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
            {video?.to && <Help label={{ py: `Huífù ${video.to}`, en: `Replying to ${video.to}` }} />}
            <div className="app-dialog-field">
              <label htmlFor={`${fieldId}-text`}><Bi label={title === COMMENT ? { py: "Nǐ de pínglùn", en: "Your comment" } : { py: "Nǐ de huífù", en: "Your reply" }} reportable={false} /></label>
              <ToneTextInput as="textarea" value={text} onChange={setText} inputProps={{ id: `${fieldId}-text`, rows: 3, minLength: video ? 2 : 3, maxLength: video ? COMMENT_MAX : 1000, required: true }} />
            </div>
            {!video && <div className="app-dialog-field">
              <label htmlFor={`${fieldId}-example`}><Bi label={{ py: "Pīnyīn lìzi (kě xuǎn)", en: "Pinyin example (optional)" }} reportable={false} /></label>
              <ToneTextInput value={examplePinyin} onChange={setExamplePinyin} inputProps={{ id: `${fieldId}-example`, maxLength: 240 }} />
            </div>}
            {draft.restored && <Help label={HELP.draftBack} />}
            {!video && <VoiceNoteInput onChange={setVoiceNote} />}
            <ErrorBox message={error} />
            <DialogButtons pending={pending} label={title === COMMENT ? { py: "Fābiǎo pínglùn", en: "Post comment" } : { py: "Fābiǎo huífù", en: "Post reply" }} onCancel={() => setOpen(false)} />
          </form>
        </Dialog>
      )}
    </>
  );
}
