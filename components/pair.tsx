"use client";

import { useLabel } from "@/components/LabelProvider";
import { PinyinWords } from "@/components/Pinyin";
import { PinyinText } from "@/components/PinyinText";
import { ReportMistake } from "@/components/ReportMistake";

type PairProps = {
  py: string;
  en: string;
  align?: "center" | "start" | "end";
  className?: string;
  /** False only for words that a person typed. Write the reason beside it, see scripts/flag-check.mjs. */
  reportable?: boolean;
  reportTarget?: { type: "post_owner"; targetId: string };
  /** Marks every word for the moving grey box (components/FollowWords.tsx). */
  words?: boolean;
};

// The one shared way to show Chinese: pinyin on top, English below. Its size is --pinyin-size in globals.css.
// Corrections from the admin's label manager are applied here, so every label gets them.
export function Pair({
  py: codePy,
  en: codeEn,
  align = "start",
  className = "",
  reportable = true,
  reportTarget,
  words = false,
}: PairProps) {
  const label = useLabel(codePy, codeEn);
  // Words written by people are never replaced.
  const { py, en } = reportTarget ? { py: codePy, en: codeEn } : label;
  return (
    <span className={`pair bi-pair ${align === "center" ? "pair--center" : align === "end" ? "pair--end" : ""} ${className}`}>
      <span className="pair-pinyin-row">
        <span className="pinyin wrap-break-word font-semibold">
          <span className="pinyin-text align-middle font-bold"><PinyinWords text={py} words={words} /></span>
        </span>
        {reportable && py.trim() && (
          <ReportMistake
            exactText={en ? `${py}\n${en}` : py}
            target={reportTarget}
            labelKey={label.key}
          />
        )}
      </span>
      {en && (
        <span className="english wrap-break-word font-normal opacity-75">
          <PinyinText text={en} />
        </span>
      )}
    </span>
  );
}
