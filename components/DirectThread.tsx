"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { sendMessageAction } from "@/app/actions/social";
import { Bi, ErrorBox } from "@/components/Bi";
import { LinkedText } from "@/components/LinkedText";
import { PinyinText } from "@/components/PinyinText";
import { AudioClip } from "@/components/AudioClip";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { UserProfileLink } from "@/components/UserProfileLink";
import { ToneTextInput } from "@/components/ToneTextInput";
import { T } from "@/lib/ui-text";
import { orNetworkError } from "@/lib/safe-action";

export type DirectMessageDTO = {
  id: string;
  senderId: string;
  mine: boolean;
  text: string;
  createdAt: string;
  senderName: string;
  senderImageUrl: string | null;
  senderRole: string;
  senderNativeSpeaker: boolean;
  hasVoiceNote: boolean;
  /** True when the sender may share links. */
  links: boolean;
};

// The messages of one private chat and the box to write a new one.
export function DirectThread({ recipientId, messages, canSend }: { recipientId: string; messages: DirectMessageDTO[]; canSend: boolean }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const endRef = useRef<HTMLDivElement>(null);
  const messageInputId = useId();

  // New messages appear without leaving the page. Each check costs server time,
  // so it runs every 20 seconds and only while the page is on screen.
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 20000);
    return () => clearInterval(timer);
  }, [router]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    start(async () => {
      const res = await orNetworkError(sendMessageAction({ recipientId, text }));
      if (res.ok) {
        setText("");
        router.refresh();
      } else setError(res.error);
    });
  }

  return (
    <div className="flex min-h-[calc(100dvh-14rem)] flex-col md:min-h-[calc(100dvh-10rem)]">
      <div className="flex-1 space-y-2">
        {messages.length === 0 && <p className="py-6 text-center text-stone-500"><Bi label={T.noMessages} /></p>}
        {messages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[85%] break-words px-4 py-2 text-lg ${m.mine ? "ml-auto" : ""}`}
            style={{
              background: "var(--post-bg)",
              border: "1px solid var(--post-border)",
              borderRadius: "8px",
            }}
          >
            <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
              <UserProfileLink userId={m.senderId} name={m.senderName} imageUrl={m.senderImageUrl} size={28} nameClassName="text-stone-700" />
              <CommunityRoleBadge role={m.senderRole} nativeSpeaker={m.senderNativeSpeaker} />
            </div>
            {m.links ? <LinkedText text={m.text} links /> : <PinyinText text={m.text} reportable />}
            {m.hasVoiceNote && (
              <AudioClip
                src={`/api/community/messages/${m.id}/audio`}
                label={{ py: "Lùyīn xiāoxi", en: "Voice message" }}
              />
            )}
            <time dateTime={m.createdAt} suppressHydrationWarning className="mt-1 block text-xs text-stone-400">
              {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </time>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      {canSend && (
        <form onSubmit={submit} className="sticky bottom-16 mt-3 space-y-2 bg-stone-50 py-2 md:bottom-0">
          <ErrorBox message={error} />
          <div className="flex items-start gap-2">
            <ToneTextInput
              value={text}
              onChange={setText}
              wrapperClassName="min-w-0 flex-1"
              inputProps={{
                id: messageInputId,
                maxLength: 1000,
                placeholder: "Pinyin or English…",
                "aria-label": "Message",
                className: "min-h-12 w-full min-w-0 rounded-lg border px-3 text-lg",
                style: { background: "var(--post-bg)", borderColor: "var(--post-border)" },
              }}
            />
            <button disabled={pending || !text.trim()} className="min-h-12 self-start bg-teal-600 px-5 text-white disabled:opacity-60" style={{ borderRadius: "8px" }}><Bi label={T.send} /></button>
          </div>
        </form>
      )}
    </div>
  );
}
