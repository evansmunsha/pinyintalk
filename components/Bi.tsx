import { errorLabel, type Label } from "@/lib/ui-text";
import { Pinyin } from "@/components/Pinyin";
import { ReportMistake } from "@/components/ReportMistake";

// Pinyin on top (larger), English meaning underneath (smaller). Size follows the parent text size.
export function Bi({
  label,
  align = "start",
  className = "",
  reportable = true,
  reportTarget,
}: {
  label: Label;
  align?: "center" | "start" | "end";
  className?: string;
  reportable?: boolean;
  reportTarget?: { type: "post_owner"; targetId: string };
}) {
  return (
    <span className={`pair bi-pair ${align === "center" ? "pair--center" : align === "end" ? "pair--end" : ""} ${className}`}>
      <span className="pair-pinyin-row">
        <span className="pinyin wrap-break-word text-[1.05em] font-semibold">
          <Pinyin text={label.py} reportable={false} reportTarget={reportTarget} />
        </span>
        {reportable && !reportTarget && <ReportMistake exactText={`${label.py}\n${label.en}`} compact />}
      </span>
      {label.en && (
        <span className="english wrap-break-word text-[0.72em] font-normal opacity-75">
          {reportTarget
            ? label.en.split(/(\s+)/).map((word, index) => word.trim()
              ? (
                <span key={index} className="inline-flex items-center gap-0.5">
                  <span>{word}</span>
                  <ReportMistake exactText={word} target={reportTarget} compact />
                </span>
              )
              : <span key={index}>{word}</span>)
            : label.en}
        </span>
      )}
    </span>
  );
}

// Error message with a pinyin headline and the English reason beneath.
export function ErrorBox({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-red-800">
      <Bi label={errorLabel(message)} align="start" />
    </div>
  );
}
