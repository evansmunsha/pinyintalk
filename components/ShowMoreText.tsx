"use client";

import { useState, type ReactNode } from "react";
import { Bi } from "@/components/Bi";

// A longer text that starts with three lines. "Show more" opens the rest.
export function ShowMoreText({ long, children }: { /** False for a short text: then there is no button. */ long: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="show-more">
      <div className={long && !open ? "show-more-short" : undefined}>{children}</div>
      {long && <button type="button" className="form-link" aria-expanded={open} onClick={() => setOpen(!open)}><Bi label={open ? { py: "Shōu qǐlái", en: "Show less" } : { py: "Xiǎnshì gèng duō", en: "Show more" }} reportable={false} /></button>}
    </div>
  );
}
