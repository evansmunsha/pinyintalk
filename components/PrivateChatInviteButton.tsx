"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { unstable_rethrow, useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { cancelPrivateChatInviteAction, inviteToPrivateChatAction } from "@/app/actions/social";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Dialog } from "@/components/Dialog";
import { DialogButtons } from "@/components/DialogButtons";
import { ToneTextInput } from "@/components/ToneTextInput";
import type { ChatState } from "@/lib/community-access";
import { showToast } from "@/lib/toast";
import { PROFILE, T } from "@/lib/ui-text";

const SEND = { py: "Fāsòng yāoqǐng", en: "Send invite" };

// The chat button on a profile page. It shows the right step for this pair of people:
// invite, invitation sent (tap to cancel), answer an invitation, wait after a decline, or open the chat.
export function PrivateChatInviteButton({ userId, state }: { userId: string; state: ChatState }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("Nǐ hǎo! Can we chat privately?");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const messageId = useId();

  function run(action: () => Promise<{ ok: true } | { ok: false; error: string }>, done: { py: string; en: string }) {
    setError("");
    start(async () => {
      try {
        const result = await action();
        if (!result.ok) return setError(result.error);
        setOpen(false);
        showToast({ type: "success", ...done });
        router.refresh();
      } catch (error) {
        // Moving to another page is not a network problem.
        unstable_rethrow(error);
        setError("Network problem. Please try again.");
      }
    });
  }

  if (state.kind === "accepted") {
    return <Link href={`/community/messages/${userId}`} className="button"><MessageCircle size={16} aria-hidden="true" /><Bi label={T.message} reportable={false} /></Link>;
  }
  if (state.kind === "received") {
    return <Link href="/community/inbox" className="button primary"><Bi label={{ py: "Huídá yāoqǐng", en: "Answer invitation" }} reportable={false} /></Link>;
  }
  if (state.kind === "wait") {
    return <Bi label={{ py: "Xiànzài bù néng yāoqǐng", en: `You can invite again after ${state.until}` }} reportable={false} />;
  }
  if (state.kind === "off") {
    return <Bi label={{ py: "Xiànzài bù jiēshòu yāoqǐng", en: "Not accepting chat invitations" }} reportable={false} />;
  }
  if (state.kind === "follow") {
    return <Bi label={{ py: "Xiān guānzhù, zài liáotiān", en: "Follow first to chat privately" }} reportable={false} />;
  }

  return (
    <>
      <button type="button" className="button" onClick={() => { setError(""); setOpen(true); }}>
        <MessageCircle size={16} aria-hidden="true" />
        <Bi label={state.kind === "sent" ? { py: "Yǐ fāchū yāoqǐng", en: "Invitation sent" } : PROFILE.chatPrivately} reportable={false} />
      </button>
      {open && state.kind === "sent" && (
        <ConfirmDialog
          title={{ py: "Qǔxiāo yāoqǐng", en: "Cancel invitation" }}
          message={error ? { py: "Chū cuò le", en: error } : { py: "Yào qǔxiāo zhège yāoqǐng ma?", en: "Take back the invitation you sent?" }}
          confirmLabel={{ py: "Qǔxiāo yāoqǐng", en: "Cancel invitation" }}
          danger
          onCancel={() => setOpen(false)}
          onConfirm={() => { if (!pending) run(() => cancelPrivateChatInviteAction(userId), { py: "Yāoqǐng yǐ qǔxiāo", en: "Invitation cancelled" }); }}
        />
      )}
      {open && state.kind === "invite" && (
        <Dialog title={PROFILE.chatPrivately} onClose={() => setOpen(false)} busy={pending}>
          <form onSubmit={(event) => {
            event.preventDefault();
            run(() => inviteToPrivateChatAction({ recipientId: userId, message }), { py: "Yǐ fāchū yāoqǐng", en: "Invitation sent" });
          }}>
            <div className="app-dialog-field">
              <label htmlFor={messageId}><Bi label={{ py: "Yāoqǐng xiāoxi", en: "Invitation message" }} reportable={false} /></label>
              <ToneTextInput as="textarea" value={message} onChange={setMessage} inputProps={{ id: messageId, required: true, maxLength: 500, rows: 3 }} />
            </div>
            <ErrorBox message={error} />
            <DialogButtons pending={pending} disabled={!message.trim()} label={SEND} onCancel={() => setOpen(false)} />
          </form>
        </Dialog>
      )}
    </>
  );
}
