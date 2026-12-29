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
      {/* A short chat sits at the bottom, close to the box, so there is no big empty space between them. */}
      <div className="flex flex-1 flex-col justify-end gap-2">
        {messages.length === 0 && <p className="py-6 text-center text-stone-500"><Bi label={T.noMessages} /></p>}
        {messages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[85%] break-words px-4 py-2 ${m.mine ? "ml-auto" : ""}`}
            style={{
              background: "var(--post-bg)",
              border: "1px solid var(--post-border)",
              borderRadius: "8px",
            }}
          >
            <div className="mb-1 flex flex-wrap items-center gap-2 text-small">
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
            <time dateTime={m.createdAt} suppressHydrationWarning className="mt-1 block text-small text-stone-400">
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
                placeholder: "Pīnyīn huò Yīngwén — Pinyin or English",
                "aria-label": "Message",
                className: "field-input",
              }}
            />
            <button disabled={pending || !text.trim()} className="button primary"><Bi label={T.send} /></button>
          </div>
        </form>
      )}
    </div>
  );
}
