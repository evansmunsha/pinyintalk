"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Heart, Trash2, X } from "lucide-react";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { LikersDialog } from "@/components/LikersDialog";
import { MarkNotificationsRead } from "@/components/MarkNotificationsRead";
import { clearNotices, markRead } from "@/lib/mark-read";
import type { LikeKind, NoticeItem } from "@/lib/notification-kinds";
import { showToast } from "@/lib/toast";
import { errorLabel } from "@/lib/ui-text";

const CLEAR = { py: "Quánbù qīngkōng", en: "Clear all" };

// The list of notifications with its two buttons, Mark all as read and Clear all. The bell and the Notifications page both use it.
// A tap goes to the right page and marks that one line as read. The small X takes one line away.
// Clearing only empties this list. Posts, comments and messages stay.
export function NoticeList({ items, unread, onOpen }: { items: NoticeItem[]; /** How many are unread, also below the last line shown. */ unread: number; /** The bell closes its panel after a tap. */ onOpen?: () => void }) {
  const router = useRouter();
  const [opened, setOpened] = useState<string[]>([]);
  const [allRead, setAllRead] = useState(false);
  const [gone, setGone] = useState<string[]>([]);
  const [asking, setAsking] = useState(false);
  const [likers, setLikers] = useState<{ kind: LikeKind; id: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lines = items.filter((item) => !gone.includes(item.id));
  const isNew = (item: NoticeItem) => item.unread && !allRead && !opened.includes(item.id);

  function open(item: NoticeItem) {
    if (isNew(item)) {
      setOpened((ids) => [...ids, item.id]);
      void markRead({ id: item.id });
    }
    if (item.href) onOpen?.();
  }

  // The line goes away at once. If the server did not get it, the line comes back.
  async function remove(item: NoticeItem) {
    setGone((ids) => [...ids, item.id]);
    if (await clearNotices({ id: item.id })) return router.refresh();
    setGone((ids) => ids.filter((id) => id !== item.id));
    showToast({ type: "error", ...errorLabel("Network problem. Please try again.") });
  }

  async function removeAll() {
    setAsking(false);
    setBusy(true);
    setError("");
    const done = await clearNotices({ all: true });
    setBusy(false);
    if (!done) return setError("Network problem. Please try again.");
    setGone(items.map((item) => item.id));
    showToast({ type: "success", py: "Yǐ qīngkōng", en: "All notifications are cleared" });
    router.refresh();
  }

  if (lines.length === 0) return <div className="notice-empty"><Bi label={{ py: "Xiànzài méiyǒu tōngzhī", en: "No notifications now." }} reportable={false} /></div>;

  return (
    <div className="notice-box">
      <div className="notice-tools">
        {unread > 0 && !allRead && <MarkNotificationsRead onDone={() => setAllRead(true)} />}
        <button type="button" className="button" disabled={busy} onClick={() => setAsking(true)}><Trash2 size={16} aria-hidden="true" /><Bi label={CLEAR} reportable={false} /></button>
      </div>
      <ErrorBox message={error} />
      <ul className="notice-list thin-scroll">
        {lines.map((item) => {
          const fresh = isNew(item);
          const words = (
            <>
              <span className="notice-dot" aria-hidden="true" />
              <span className="notice-words">{fresh && <span className="sr-only">New. </span>}<Bi label={item.label} reportable={false} /></span>
              <span className="notice-time"><Bi label={item.time} align="end" reportable={false} /></span>
            </>
          );
          return (
            <li key={item.id} className="notice-row" data-new={fresh ? "" : undefined}>
              {item.href
                ? <Link href={item.href} prefetch={false} className="notice-line" onClick={() => open(item)}>{words}</Link>
                : <button type="button" className="notice-line" onClick={() => open(item)}>{words}</button>}
              {/* "… and 5 others liked": this opens all names. */}
              {item.likes && <button type="button" className="app-icon-button" aria-label="See who liked it" title="See who liked it" onClick={() => setLikers(item.likes ?? null)}><Heart size={18} aria-hidden="true" /></button>}
              <button type="button" className="app-icon-button" aria-label={`Clear: ${item.label.en}`} title="Clear" onClick={() => void remove(item)}><X size={18} aria-hidden="true" /></button>
            </li>
          );
        })}
      </ul>
      {likers && <LikersDialog kind={likers.kind} id={likers.id} onClose={() => setLikers(null)} />}
      {asking && <ConfirmDialog title={CLEAR} message={{ py: "Yào qīngkōng suǒyǒu tōngzhī ma? Tiězi hé xiāoxi hái zài", en: "Empty this list? Your posts, comments and messages stay. Warnings from the admin stay under Settings, Account." }} confirmLabel={CLEAR} danger onCancel={() => setAsking(false)} onConfirm={() => void removeAll()} />}
    </div>
  );
}
