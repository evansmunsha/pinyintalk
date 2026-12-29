"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { closeCardAction } from "@/app/actions/seen-cards";
import { Bi, ErrorBox } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { MarkNotificationsRead } from "@/components/MarkNotificationsRead";
import { NoticeList } from "@/components/NoticeList";
import { NOTICES_READ_EVENT } from "@/lib/mark-read";
import type { NoticeItem } from "@/lib/notification-kinds";

// The bell asks the server for a new number at most once a minute. This saves internet and money.
const COUNT_AGAIN_MS = 60_000;

// The bell in the top bar. A tap opens the newest notifications: under the bell on a computer, from the bottom on a phone.
export function NotificationBell({ initialUnread }: { initialUnread: number }) {
  const pathname = usePathname();
  const [unread, setUnread] = useState(initialUnread);
  const [place, setPlace] = useState<{ top: number; right: number } | null>(null);
  const [items, setItems] = useState<NoticeItem[] | null>(null);
  const [offerAlerts, setOfferAlerts] = useState(false);
  const [error, setError] = useState("");
  const lastCount = useRef(0);

  const countAgain = useCallback(async () => {
    lastCount.current = Date.now();
    try {
      const response = await fetch("/api/notifications?count=1");
      if (response.ok) setUnread(((await response.json()) as { unread: number }).unread);
    } catch {
      // Without internet the old number stays.
    }
  }, []);

  // The number from the server is fresh when the app opens, so the first count waits a minute.
  useEffect(() => {
    lastCount.current = Date.now();
  }, []);

  // Counts again after moving to another page, and after coming back to the app.
  useEffect(() => {
    const countIfOld = () => {
      if (document.visibilityState === "visible" && lastCount.current && Date.now() - lastCount.current > COUNT_AGAIN_MS) void countAgain();
    };
    countIfOld();
    document.addEventListener("visibilitychange", countIfOld);
    return () => document.removeEventListener("visibilitychange", countIfOld);
  }, [pathname, countAgain]);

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
      lastCount.current = Date.now();
      setUnread(data.unread);
      setItems(data.items);
      setOfferAlerts(Boolean(data.offerAlerts));
    } catch {
      setError("Network problem. Please try again.");
    }
  }
  const close = () => setPlace(null);
  // The line about phone alerts shows once. After any tap on it, it never comes back.
  const closeOffer = () => { setOfferAlerts(false); void closeCardAction("phone-alerts").catch(() => undefined); };

  return (
    <>
      <button type="button" className="bell-button" aria-haspopup="dialog" aria-label={unread ? `Notifications, ${unread} new` : "Notifications"} title="Notifications" onClick={(event) => void open(event.currentTarget)}>
        <Bell size={20} aria-hidden="true" />
        {unread > 0 && <span className="bell-count" aria-hidden="true">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {place && (
        <Dialog title={{ py: "Tōngzhī", en: "Notifications" }} onClose={close} under={place}>
          <ErrorBox message={error} />
          {!items && !error && <Bi label={{ py: "Zhèngzài dǎkāi", en: "Opening…" }} reportable={false} />}
          {items?.length === 0 && <Bi label={{ py: "Hái méiyǒu tōngzhī", en: "Nothing yet. Replies to your posts will appear here." }} reportable={false} />}
          {items && items.length > 0 && <NoticeList items={items} onOpen={close} />}
          {offerAlerts && (
            <div className="app-banner">
              <Bi label={{ py: "Xiǎng zài shǒujī shàng shōudào tíxǐng ma?", en: "Do you want alerts on your phone?" }} reportable={false} />
              <div className="form-actions">
                <Link href="/me/settings/notifications#phone-alerts" className="button primary" onClick={() => { closeOffer(); close(); }}><Bi label={{ py: "Kàn yíxià", en: "Show me" }} reportable={false} /></Link>
                <button type="button" className="button" onClick={closeOffer}><Bi label={{ py: "Bú yào", en: "No, thanks" }} reportable={false} /></button>
              </div>
            </div>
          )}
          <div className="bell-actions">
            {unread > 0 && <MarkNotificationsRead onDone={() => setItems((list) => list?.map((item) => ({ ...item, unread: false })) ?? null)} />}
            <Link href="/me/notifications" className="button" onClick={close}><Bi label={{ py: "Kàn quánbù", en: "See all" }} reportable={false} /></Link>
          </div>
        </Dialog>
      )}
    </>
  );
}
