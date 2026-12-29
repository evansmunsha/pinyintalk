"use client";

import { useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { closeCardAction } from "@/app/actions/seen-cards";
import { Bi } from "@/components/Bi";

const KEY = "pinyin-talk-hidden-announcement";
const EVENT = "pinyin-talk-announcement";
const subscribe = (update: () => void) => {
  window.addEventListener(EVENT, update);
  return () => window.removeEventListener(EVENT, update);
};
const readHidden = () => {
  try { return localStorage.getItem(KEY); } catch { return null; }
};

// The admin's short message at the top of the app. After closing it, it never comes back.
export function AnnouncementBanner({ announcement }: { announcement: { id: string; py: string; en: string } }) {
  const hiddenId = useSyncExternalStore(subscribe, readHidden, () => announcement.id);
  if (hiddenId === announcement.id) return null;
  return (
    <div className="app-banner" role="status">
      <Bi label={announcement} reportable={false} />
      <button
        type="button"
        className="app-icon-button"
        aria-label="Close"
        onClick={() => {
          try { localStorage.setItem(KEY, announcement.id); } catch { /* private windows may refuse */ }
          window.dispatchEvent(new Event(EVENT));
          void closeCardAction(`announcement:${announcement.id}`).catch(() => undefined);
        }}
      >
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
