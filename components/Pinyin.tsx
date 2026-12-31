import { ReportMistake } from "@/components/ReportMistake";
import { splitPinyinText, syllableCount } from "@/lib/pinyin-tones";

// Pinyin coloured by tone. Its size is --pinyin-size in globals.css.
export function Pinyin({
  text,
  className = "",
  reportable = true,
  reportText,
  reportTarget,
  words = false,
}: {
  text: string;
  className?: string;
  reportable?: boolean;
  reportText?: string;
  reportTarget?: { type: "post_owner"; targetId: string };
  /** Marks every word, so the grey box of <FollowWords> can stand behind it. */
  words?: boolean;
}) {
  const renderToneText = (value: string) => {
    return splitPinyinText(value).map(({ text: piece, tone }, index) => {
      if (tone === null) return <span key={index}>{piece}</span>;
      const colorVar = ["--tone-first", "--tone-second", "--tone-third", "--tone-fourth"][tone - 1] ?? "--tone-neutral";
      return <span key={index} className="pinyin-tone" style={{ color: `var(${colorVar})` }}>{piece}</span>;
    });
  };

  return (
    <span className={`pinyin-text align-middle font-bold ${className}`}>
      <span>
        {words ? text.split(/(\s+)/).map((piece, index) => {
          const word = /^([^\p{L}\p{N}]*)([\s\S]*?)([^\p{L}\p{N}]*)$/u.exec(piece);
          if (!word?.[2]) return piece;
          return <span key={index}>{word[1]}<span data-word={syllableCount(word[2])} data-stop={/[,.;:!?，。！？；：…]/.test(word[3]) ? "" : undefined}>{renderToneText(word[2])}</span>{word[3]}</span>;
        }) : renderToneText(text)}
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
