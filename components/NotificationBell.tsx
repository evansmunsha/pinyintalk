"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { Bi, ErrorBox } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { NoticeList } from "@/components/NoticeList";
import { LIVE_UNREAD_EVENT } from "@/lib/live";
import { NOTICES_READ_EVENT } from "@/lib/mark-read";
import type { NoticeItem } from "@/lib/notification-kinds";
import { useClosed } from "@/lib/useClosed";

// The bell in the top bar. The number comes from the live check (components/LiveUpdates.tsx). A tap opens the newest notifications: under the bell on a computer, from the bottom on a phone.
export function NotificationBell({ initialUnread }: { initialUnread: number }) {
  const [unread, setUnread] = useState(initialUnread);
  const [place, setPlace] = useState<{ top: number; right: number } | null>(null);
  const [items, setItems] = useState<NoticeItem[] | null>(null);
  const [offerAlerts, setOfferAlerts] = useState(false);
  const [error, setError] = useState("");

  const countAgain = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications?count=1");
      if (response.ok) setUnread(((await response.json()) as { unread: number }).unread);
    } catch {
      // Without internet the old number stays.
    }
  }, []);

  useEffect(() => {
    const show = (event: Event) => setUnread((event as CustomEvent<number>).detail);
    window.addEventListener(LIVE_UNREAD_EVENT, show);
    return () => window.removeEventListener(LIVE_UNREAD_EVENT, show);
  }, []);

  // Counts again at once when something was marked as read.
  useEffect(() => {
    window.addEventListener(NOTICES_READ_EVENT, countAgain);
    return () => window.removeEventListener(NOTICES_READ_EVENT, countAgain);
  }, [countAgain]);

  async function open(button: HTMLButtonElement) {
    const box = button.getBoundingClientRect();
    setPlace({ top: Math.max(8, box.bottom + 8), right: Math.max(8, document.documentElement.clientWidth - box.right) });
    setItems(null);
    setError("");
    try {
      const response = await fetch("/api/notifications");
      if (!response.ok) throw new Error("not ok");
      const data = (await response.json()) as { unread: number; items: NoticeItem[]; offerAlerts?: boolean };
      setUnread(data.unread);
      setItems(data.items);
      setOfferAlerts(Boolean(data.offerAlerts));
    } catch {
      setError("Network problem. Please try again.");
    }
  }
  const close = () => setPlace(null);
  // The line about phone alerts shows once. After any tap on it, it never comes back.
  const [offerClosed, closeOffer] = useClosed("phone-alerts");

  return (
    <>
      <button type="button" className="bell-button" aria-haspopup="dialog" aria-label={unread ? `Notifications, ${unread} new` : "Notifications"} title="Notifications" onClick={(event) => void open(event.currentTarget)}>
        <Bell size={20} aria-hidden="true" />
        {unread > 0 && <span className="bell-count" aria-hidden="true">{unread > 99 ? "99+" : unread}</span>}
      </button>
      {place && (
        <Dialog title={{ py: "Tōngzhī", en: "Notifications" }} onClose={close} under={place}>
          <ErrorBox message={error} />
          {!items && !error && <Bi label={{ py: "Zhèngzài dǎkāi", en: "Opening…" }} reportable={false} />}
          {items && <NoticeList items={items} unread={unread} onOpen={close} />}
          {offerAlerts && !offerClosed && (
            <div className="app-banner">
              <Bi label={{ py: "Xiǎng zài shǒujī shàng shōudào tíxǐng ma?", en: "Do you want alerts on your phone?" }} reportable={false} />
              <div className="form-actions">
                <Link href="/me/settings/notifications#phone-alerts" className="button primary" onClick={() => { closeOffer(); close(); }}><Bi label={{ py: "Kàn yíxià", en: "Show me" }} reportable={false} /></Link>
                <button type="button" className="button" onClick={closeOffer}><Bi label={{ py: "Bú yào", en: "No, thanks" }} reportable={false} /></button>
              </div>
            </div>
          )}
          <div className="bell-actions">
            <Link href="/me/notifications" className="button" onClick={close}><Bi label={{ py: "Kàn quánbù", en: "See all" }} reportable={false} /></Link>
          </div>
        </Dialog>
      )}
    </>
  );
}
