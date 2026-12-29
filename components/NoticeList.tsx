"use client";

import Link from "next/link";
import { useState } from "react";
import { Bi } from "@/components/Bi";
import { markRead } from "@/lib/mark-read";
import type { NoticeItem } from "@/lib/notification-kinds";

// The list of notifications. The bell and the Notifications page both use it.
// A tap goes to the right page and marks that one line as read.
export function NoticeList({ items, onOpen }: { items: NoticeItem[]; /** The bell closes its panel after a tap. */ onOpen?: () => void }) {
  const [opened, setOpened] = useState<string[]>([]);

  function open(item: NoticeItem) {
    if (item.unread && !opened.includes(item.id)) {
      setOpened((ids) => [...ids, item.id]);
      void markRead({ id: item.id });
    }
    if (item.href) onOpen?.();
  }

  return (
    <ul className="notice-list">
      {items.map((item) => {
        const unread = item.unread && !opened.includes(item.id);
        const className = `notice-line${unread ? " notice-line--new" : ""}`;
        const words = (
          <>
            <Bi label={item.label} reportable={false} />
            <small>{unread && <strong>New · </strong>}{item.time}</small>
          </>
        );
        return (
          <li key={item.id}>
            {item.href
              ? <Link href={item.href} prefetch={false} className={className} onClick={() => open(item)}>{words}</Link>
              : <button type="button" className={className} onClick={() => open(item)}>{words}</button>}
          </li>
        );
      })}
    </ul>
  );
}
