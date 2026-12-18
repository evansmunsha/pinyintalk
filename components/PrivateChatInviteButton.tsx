"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { inviteToPrivateChatAction } from "@/app/actions/social";
import { Bi } from "@/components/Bi";
import { ToneTextInput } from "@/components/ToneTextInput";
import type { PrivateChatStatus } from "@/lib/community-access";
import { PROFILE, T } from "@/lib/ui-text";

export function PrivateChatInviteButton({
  userId,
  label,
  initialStatus = null,
  reportable = false,
}: {
  userId: string;
  label?: { py: string; en: string };
  initialStatus?: PrivateChatStatus | null;
  reportable?: boolean;
}) {
  const [chatStatus, setChatStatus] = useState<PrivateChatStatus | null>(initialStatus);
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
        setChatStatus("pending");
        setComposing(false);
      }
      else setError(result.error);
    });
  }

  return (
    <div className="space-y-1">
      {chatStatus && (
        <Link href={`/community/messages/${userId}`} className="flex min-h-11 items-center justify-center border border-stone-300 px-4" style={{ borderRadius: "8px" }}>
          <Bi label={T.message} reportable={reportable} />
        </Link>
      )}
      {!chatStatus && !composing && (
        <button type="button" onClick={() => setComposing(true)} className="min-h-11 border border-teal-600 bg-white px-4 text-sm text-teal-800" style={{ borderRadius: "8px" }}>
          <Bi label={label ?? PROFILE.chatPrivately} reportable={reportable} />
        </button>
      )}
      {composing && !chatStatus && (
        <form onSubmit={invite} className="space-y-2 border border-stone-200 bg-white p-3" style={{ borderRadius: "8px" }}>
          <label htmlFor={messageInputId}>
            <Bi label={{ py: "yāoqǐng xiāoxi", en: "Invitation message" }} align="start" />
          </label>
          <ToneTextInput
            as="textarea"
            value={message}
            onChange={setMessage}
            defaultOpen={false}
            inputProps={{ id: messageInputId, required: true, maxLength: 500, rows: 2, className: "w-full border border-stone-300 bg-white p-2", style: { borderRadius: "8px" } }}
          />
          <div className="flex gap-2">
            <button type="button" disabled={pending} onClick={() => setComposing(false)} className="min-h-11 flex-1 border border-stone-300 disabled:opacity-60" style={{ borderRadius: "8px" }}>
              <Bi label={{ py: "qǔxiāo", en: "Cancel" }} />
            </button>
            <button type="submit" disabled={pending || !message.trim()} className="min-h-11 flex-1 bg-teal-700 text-white disabled:opacity-60" style={{ borderRadius: "8px" }}>
              <Bi label={{ py: pending ? "zhèngzài fāsòng" : "fāsòng yāoqǐng", en: pending ? "Sending…" : "Send invite" }} />
            </button>
          </div>
        </form>
      )}
      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
  );
}
