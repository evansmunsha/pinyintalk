"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Bi } from "@/components/Bi";
import { numberInPinyin } from "@/lib/dates";

// The answers under one comment. One or two are simply there. More than two are behind "Show 5 replies".
export function MoreAnswers({ count, children }: { count: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  // After a person writes a new answer, the list opens, so they see their own words.
  const [known, setKnown] = useState(count);
  if (count !== known) {
    setKnown(count);
    if (count > known) setOpen(true);
  }
  if (count <= 2) return children;
  const py = count < 100 ? numberInPinyin(count).replace(/^èr$/, "liǎng") : String(count);
  return (
    <>
      <button type="button" className="button answers-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
        <Bi label={open ? { py: "Shōu qǐ huífù", en: "Hide replies" } : { py: `Kàn ${py} gè huífù`, en: `Show ${count} replies` }} reportable={false} />
      </button>
      {open && children}
    </>
  );
}
