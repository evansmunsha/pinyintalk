"use client";

import { useCallback, useSyncExternalStore } from "react";
import { closeCardAction } from "@/app/actions/seen-cards";
import type { CardName } from "@/lib/seen-card-names";

const EVENT = "pt-card-closed";
const keyOf = (card: CardName) => `pt-closed-${card}`;
const subscribe = (update: () => void) => {
  window.addEventListener(EVENT, update);
  return () => window.removeEventListener(EVENT, update);
};

// Remembers on this phone that a card was closed. It also works before the database push.
export function closeHere(card: CardName) {
  try { localStorage.setItem(keyOf(card), "1"); } catch { /* private windows may refuse */ }
  window.dispatchEvent(new Event(EVENT));
}

// A card that closes once and never comes back. The database remembers it for all devices, and this phone remembers it too.
export function useClosed(card: CardName): [closed: boolean, close: () => void] {
  const closed = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(keyOf(card)) === "1"; } catch { return false; }
  }, () => false);
  const close = useCallback(() => {
    closeHere(card);
    void closeCardAction(card).catch(() => undefined);
  }, [card]);
  return [closed, close];
}
