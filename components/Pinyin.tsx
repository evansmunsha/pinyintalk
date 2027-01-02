import { ReportMistake } from "@/components/ReportMistake";
import type { ReportTarget } from "@/lib/open-report";
import { splitPinyinText, syllableCount } from "@/lib/pinyin-tones";

const COLOURS = ["--tone-first", "--tone-second", "--tone-third", "--tone-fourth"];

function renderToneText(value: string) {
  return splitPinyinText(value).map(({ text: piece, tone }, index) => {
    if (tone === null) return <span key={index}>{piece}</span>;
    return <span key={index} className="pinyin-tone" style={{ color: `var(${COLOURS[tone - 1] ?? "--tone-neutral"})` }}>{piece}</span>;
  });
}

// Only the coloured words. Pair uses it, because Pair puts the flag beside them. Everybody else uses Pinyin.
export function PinyinWords({ text, words = false }: { text: string; words?: boolean }) {
  return (
    <span>
      {words ? text.split(/(\s+)/).map((piece, index) => {
        const word = /^([^\p{L}\p{N}]*)([\s\S]*?)([^\p{L}\p{N}]*)$/u.exec(piece);
        if (!word?.[2]) return piece;
        return <span key={index}>{word[1]}<span data-word={syllableCount(word[2])} data-stop={/[,.;:!?，。！？；：…]/.test(word[3]) ? "" : undefined}>{renderToneText(word[2])}</span>{word[3]}</span>;
      }) : renderToneText(text)}
    </span>
  );
}

// Pinyin coloured by tone, with the small flag at the end. Its size is --pinyin-size in globals.css.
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
  /** False only for words that a person typed. Write the reason beside it, see scripts/flag-check.mjs. */
  reportable?: boolean;
  reportText?: string;
  reportTarget?: ReportTarget;
  /** Marks every word, so the grey box of <FollowWords> can stand behind it. */
  words?: boolean;
}) {
  return (
    <span className={`pinyin-text align-middle font-bold ${className}`}>
      <PinyinWords text={text} words={words} />
      {reportable && text.trim() ? (
        <ReportMistake
          exactText={reportText ?? text}
          target={reportTarget}
        />
      ) : null}
    </span>
  );
}
