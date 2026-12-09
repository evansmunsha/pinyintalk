import { ReportMistake } from "@/components/ReportMistake";
import { splitPinyinText } from "@/lib/pinyin-tones";

export function Pinyin({
  text,
  className = "",
  reportable = true,
  reportText,
  reportTarget,
}: {
  text: string;
  className?: string;
  reportable?: boolean;
  reportText?: string;
  reportTarget?: { type: "post_owner"; targetId: string };
}) {
  const renderToneText = (value: string) => {
    return splitPinyinText(value).map(({ text: piece, tone }, index) => {
      if (tone === null) return <span key={index}>{piece}</span>;
      const colorVar = ["--tone-first", "--tone-second", "--tone-third", "--tone-fourth"][tone - 1] ?? "--tone-neutral";
      return <span key={index} className="pinyin-tone" style={{ color: `var(${colorVar})` }}>{piece}</span>;
    });
  };

  return (
    <span className={`align-middle font-bold text-[1.08em] ${className}`}>
      <span>
        {renderToneText(text)}
      </span>
      {reportable && text.trim() ? (
        <ReportMistake
          exactText={reportText ?? text}
          target={reportTarget}
          compact
        />
      ) : null}
    </span>
  );
}
