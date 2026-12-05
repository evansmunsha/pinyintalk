import { errorLabel, type Label } from "@/lib/ui-text";
import { Pinyin } from "@/components/Pinyin";
import { ReportMistake } from "@/components/ReportMistake";

// Pinyin on top (larger), English meaning underneath (smaller). Size follows the parent text size.
export function Bi({
  label,
  align = "center",
  className = "",
  reportable = true,
}: {
  label: Label;
  align?: "center" | "start";
  className?: string;
  reportable?: boolean;
}) {
  return (
    <span
    
      className={`flex flex-col leading-snug ${align === "center" ? "items-center text-center" : "items-start text-left"} ${className}`}
    >
      <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
        <span className="wrap-break-word text-[1.05em] font-semibold"><Pinyin text={label.py} reportable={false} /></span>
        {reportable && <ReportMistake exactText={`${label.py}\n${label.en}`} />}
      </span>
      <span className="wrap-break-word text-[0.72em] font-normal opacity-75">{label.en}</span>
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
