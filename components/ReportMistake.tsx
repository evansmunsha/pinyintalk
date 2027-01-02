"use client";

import { createContext, useContext, type SyntheticEvent } from "react";
import { Flag } from "lucide-react";
import { openReport, type ReportTarget } from "@/lib/open-report";

// True inside the "Report a mistake" popup. It is the one place of the app where no flag shows: a flag there would report the report.
export const InsideReport = createContext(false);

// Inside a button, tab, link or tick row the flag is only for a finger or a mouse. A screen reader hears one plain button there,
// not a button in a button, and the Tab key stops once. The popup gives the focus back to that button.
function markInside(flag: HTMLSpanElement | null) {
  if (!flag?.parentElement?.closest("a, button, summary, label")) return;
  flag.setAttribute("aria-hidden", "true");
  flag.removeAttribute("tabindex");
}

// The tiny flag at the end of a pinyin line. It means "there is a mistake in these words". Every pinyin of the app has it,
// see scripts/flag-check.mjs. Without a target the report goes to the admin. With a target it goes to the owner of that post.
// The popup itself is components/ReportPopup.tsx. It lives once in app/layout.tsx, so it stays open when the words go away.
export function ReportMistake({ exactText, target, labelKey }: {
  exactText: string;
  /** Tells the admin exactly which label to correct. */
  labelKey?: string;
  target?: ReportTarget;
}) {
  const insideReport = useContext(InsideReport);
  if (insideReport) return null;

  // Labels often sit inside a link or button. The tap must never reach it.
  function show(event: SyntheticEvent) {
    event.preventDefault();
    event.stopPropagation();
    openReport({ exactText, target, labelKey });
  }

  return (
    <span
      ref={markInside}
      role="button"
      tabIndex={0}
      aria-label="Report a mistake"
      title="Report a mistake"
      onClick={show}
      onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") show(event); }}
      className="pt-report-control inline-flex shrink-0 cursor-pointer items-center justify-center"
    >
      <Flag aria-hidden="true" />
    </span>
  );
}
