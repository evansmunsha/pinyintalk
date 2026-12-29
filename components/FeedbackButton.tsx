"use client";

import { useState, useTransition } from "react";
import { MessageSquareHeart } from "lucide-react";
import { sendFeedbackAction } from "@/app/actions/feedback";
import { Bi, ErrorBox } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { DialogButtons } from "@/components/DialogButtons";
import { CheckField, ToneField } from "@/components/FormParts";
import { Help } from "@/components/Help";
import { FEEDBACK_KINDS, FEEDBACK_MAX, SHOW_NAME_MAX, type FeedbackKind } from "@/lib/feedback";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { useBrowserDraft } from "@/lib/useBrowserDraft";
import { HELP, T } from "@/lib/ui-text";

const TITLE = { py: "Fāsòng fǎnkuì", en: "Send feedback" };
const KINDS = Object.keys(FEEDBACK_KINDS) as FeedbackKind[];

// The button that opens "Send feedback". It is in Settings under Feedback and help.
export function FeedbackButton({ withWords = false }: { withWords?: boolean }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<FeedbackKind | null>(null);
  const [text, setText] = useState("");
  const [mayShow, setMayShow] = useState(false);
  const [showName, setShowName] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  // The words stay in this browser until the message is sent.
  const draft = useBrowserDraft("feedback", { kind, text, mayShow, showName }, (old) => { setKind(old.kind); setText(old.text); setMayShow(old.mayShow); setShowName(old.showName); });

  // Sends the message. If it fails, the typed words stay in the popup.
  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!kind) return setError("Please choose Problem, Idea or Kind word first.");
    setError("");
    start(async () => {
      const result = await orNetworkError(sendFeedbackAction({ kind, text, mayShow: kind === "kind" && mayShow, showName }));
      if (!result.ok) return setError(result.error);
      setOpen(false);
      setKind(null);
      setText("");
      setMayShow(false);
      setShowName("");
      showToast({ type: "success", py: "Xièxie nǐ! Wǒmen huì kàn de.", en: "Thank you! We will read your message." });
    });
  }

  return (
    <>
      <button type="button" className={withWords ? "button" : "app-icon-button app-icon-button--boxed"} title={TITLE.en} aria-label={withWords ? undefined : TITLE.en} aria-haspopup="dialog" onClick={() => { setError(""); setOpen(true); }}>
        <MessageSquareHeart size={20} aria-hidden="true" />
        {withWords && <Bi label={TITLE} reportable={false} />}
      </button>
      {open && (
        <Dialog title={TITLE} onClose={() => setOpen(false)} busy={pending}>
          <form onSubmit={submit}>
            <div className="form-actions" role="radiogroup" aria-label="Kind of message">
              {KINDS.map((key) => (
                <button key={key} type="button" role="radio" aria-checked={kind === key} className={`button ${kind === key ? "primary" : ""}`} onClick={() => { setKind(key); setError(""); }}>
                  <Bi label={FEEDBACK_KINDS[key]} reportable={false} />
                </button>
              ))}
            </div>
            <ToneField label={{ py: "Nǐ xiǎng shuō shénme?", en: "Your message, in pinyin or English" }} value={text} onChange={setText} min={3} max={FEEDBACK_MAX} rows={5} counter required />
            {draft.restored && <Help label={HELP.draftBack} />}
            {kind === "kind" && (
              <>
                <CheckField checked={mayShow} onChange={setMayShow}>
                  <Bi label={{ py: "Nǐ kěyǐ zài shǒuyè xiǎnshì wǒ de huà", en: "You may show my words on the first page, with a name" }} reportable={false} />
                </CheckField>
                <Help label={{ py: "Nǐ suíshí kěyǐ ná xiàlái: zài Shèzhì, “Fǎnkuì hé bāngzhù”", en: "The admin reads them first. You can take them off at any time under Settings, Feedback and help, or by writing to us." }} />
                {mayShow && (
                  <>
                    <ToneField label={{ py: "Gēn wǒ de huà yìqǐ xiǎnshì de míngzi", en: "The name to show with my words" }} value={showName} onChange={setShowName} max={SHOW_NAME_MAX} />
                    <Help label={HELP.feedbackName} />
                  </>
                )}
              </>
            )}
            <ErrorBox message={error} />
            <DialogButtons pending={pending} label={T.send} onCancel={() => setOpen(false)} />
          </form>
        </Dialog>
      )}
    </>
  );
}
