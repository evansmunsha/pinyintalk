"use client";

import { useId, useState, useTransition } from "react";
import { inviteToPrivateChatAction } from "@/app/actions/social";
import { Bi } from "@/components/Bi";
import { ToneTextInput } from "@/components/ToneTextInput";

export function PrivateChatInviteButton({ userId, label }: { userId: string; label?: { py: string; en: string } }) {
  const [sent, setSent] = useState(false);
  const [composing, setComposing] = useState(false);
  const [message, setMessage] = useState("Hi! Can we chat privately?");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const messageInputId = useId();

  function invite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    start(async () => {
      const result = await inviteToPrivateChatAction({ recipientId: userId, message });
      if (result.ok) {
        setSent(true);
        setComposing(false);
      }
      else setError(result.error);
    });
  }

  return (
    <div className="space-y-1">
      {!sent && !composing && (
        <button type="button" onClick={() => setComposing(true)} className="min-h-11 rounded-full border border-teal-600 bg-white px-4 text-sm text-teal-800">
          <Bi label={label ?? { py: "sīxiàng liáotiān", en: "Chat privately" }} />
        </button>
      )}
      {composing && !sent && (
        <form onSubmit={invite} className="space-y-2 rounded-xl border border-stone-200 bg-white p-3">
          <label htmlFor={messageInputId}>
            <Bi label={{ py: "yāoqǐng xiāoxi", en: "Invitation message" }} align="start" />
          </label>
          <ToneTextInput
            as="textarea"
            value={message}
            onChange={setMessage}
            defaultOpen={false}
            inputProps={{ id: messageInputId, required: true, maxLength: 500, rows: 2, className: "w-full rounded-lg border border-stone-300 bg-white p-2" }}
          />
          <div className="flex gap-2">
            <button type="button" disabled={pending} onClick={() => setComposing(false)} className="min-h-11 flex-1 rounded-xl border border-stone-300 disabled:opacity-60">
              <Bi label={{ py: "qǔxiāo", en: "Cancel" }} />
            </button>
            <button type="submit" disabled={pending || !message.trim()} className="min-h-11 flex-1 rounded-xl bg-teal-700 text-white disabled:opacity-60">
              <Bi label={{ py: pending ? "zhèngzài fāsòng" : "fāsòng yāoqǐng", en: pending ? "Sending…" : "Send invite" }} />
            </button>
          </div>
        </form>
      )}
      {sent && <p className="text-xs text-emerald-700"><Bi label={{ py: "yǐ fā chū yāoqǐng", en: "Invitation sent" }} align="start" /></p>}
      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
  );
}
