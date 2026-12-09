import { Pinyin } from "@/components/Pinyin";
import { PinyinText } from "@/components/PinyinText";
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
  reportable = true,
  reportTarget,
}: PairProps) {
  return (
    <span className={`pair bi-pair ${align === "center" ? "pair--center" : align === "end" ? "pair--end" : ""} ${className}`}>
      <span className="pair-pinyin-row">
        <span className="pinyin wrap-break-word text-[1.05em] font-semibold">
          <Pinyin text={py} reportable={false} reportTarget={reportTarget} />
        </span>
        {reportable && (
          <ReportMistake
            exactText={en ? `${py}\n${en}` : py}
            target={reportTarget}
            compact
          />
        )}
      </span>
      {en && (
        <span className="english wrap-break-word text-[0.72em] font-normal opacity-75">
          <PinyinText text={en} />
        </span>
      )}
    </span>
  );
}
