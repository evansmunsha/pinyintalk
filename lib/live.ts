"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

// What the live check (components/LiveUpdates.tsx) and the rest of the app tell each other.

/** The number for the bell. "detail" is how many are unread. */
export const LIVE_UNREAD_EVENT = "pinyin-talk-live-unread";

// ---------- "Please do not refresh now" ----------

const holding = new Set<object>();

/** While "active" is true, nothing refreshes the page. For recording, listening and sounds. "who" is any object of the caller. */
export function holdRefresh(who: object, active: boolean) {
  if (active) holding.add(who);
  else holding.delete(who);
}
export const refreshIsHeld = () => holding.size > 0;

export function useHoldRefresh(active: boolean) {
  const [me] = useState<object>(() => ({}));
  useEffect(() => {
    holdRefresh(me, active);
    return () => holdRefresh(me, false);
  }, [me, active]);
}

// ---------- Are plans open? ----------

// Null until the first answer. Then the page shows what the server decided when it drew the page.
let plansOpen: boolean | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

export const arePlansOpen = () => plansOpen;
export function setPlansOpen(open: boolean) {
  if (open === plansOpen) return;
  plansOpen = open;
  listeners.forEach((listener) => listener());
}
export const usePlansOpen = () => useSyncExternalStore(subscribe, arePlansOpen, () => null);
