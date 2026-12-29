"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import type { CardName } from "@/lib/seen-card-names";
import { useClosed } from "@/lib/useClosed";

// A tip, banner or welcome card with a small X in the corner. After a tap on the X it never comes back.
// The page asks lib/seen-cards.ts first, so a card that was closed on another phone is not drawn at all.
export function ClosableCard({ card, className, label, children }: { card: CardName; className: string; /** The name of the card for a screen reader. */ label: string; children: ReactNode }) {
  const [closed, close] = useClosed(card);
  if (closed) return null;
  return (
    <section className={`${className} closable-card`} aria-label={label}>
      <button type="button" className="app-icon-button closable-card-x" aria-label="Close" title="Close" onClick={close}><X size={18} aria-hidden="true" /></button>
      {children}
    </section>
  );
}
