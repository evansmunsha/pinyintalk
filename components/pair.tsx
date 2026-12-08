import { Pinyin } from "@/components/Pinyin";
import { ReportMistake } from "@/components/ReportMistake";

type PairProps = {
  py: string;
  en: string;
  align?: "center" | "start" | "end";
  className?: string;
  reportable?: boolean;
  reportTarget?: { type: "post_owner"; targetId: string };
};

export function Pair({
  py,
  en,
  align = "start",
  className = "",
  reportable = false,
  reportTarget,
}: PairProps) {
  return (
    <span className={`pair bi-pair ${align === "center" ? "pair--center" : align === "end" ? "pair--end" : ""} ${className}`}>
      <span className="pair-pinyin-row">
        <span className="pinyin wrap-break-word text-[1.05em] font-semibold">
          <Pinyin text={py} reportable={false} reportTarget={reportTarget} />
        </span>
        {reportable && !reportTarget && <ReportMistake exactText={`${py}\n${en}`} compact />}
      </span>
      {en && (
        <span className="english wrap-break-word text-[0.72em] font-normal opacity-75">
          {reportTarget
            ? en.split(/(\s+)/).map((word, index) => word.trim()
              ? (
                <span key={index} className="inline-flex items-center gap-0.5">
                  <span>{word}</span>
                  <ReportMistake exactText={word} target={reportTarget} compact />
                </span>
              )
              : <span key={index}>{word}</span>)
            : en}
        </span>
      )}
    </span>
  );
}
