"use client";

import { splitPinyinText } from "@/lib/pinyin-tones";
import { ReportMistake } from "@/components/ReportMistake";

const WORD = /([A-Za-züÜāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+)/gi;
const TONE_MARK = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i;
const TONE_VARIABLES = ["--tone-first", "--tone-second", "--tone-third", "--tone-fourth"];

// Words that may hold some pinyin: what people typed, and the English line under a pinyin line that has the flag already.
export function PinyinText({
  text,
  className = "",
  reportable = false /* no flag: words of a person */,
  reportText,
}: {
  text: string;
  className?: string;
  reportable?: boolean;
  reportText?: string;
}) {
  return (
    <>
      <span className={className}>
        {text.split(WORD).map((part, index) => {
          const isPinyin = index % 2 === 1 && (TONE_MARK.test(part) || part.toLowerCase() === "ma");
          if (!isPinyin) return <span key={index}>{part}</span>;

          return (
            <span key={index} className="font-semibold">
              {splitPinyinText(part).map(({ text: syllable, tone }, syllableIndex) => {
                if (tone === null) return <span key={syllableIndex}>{syllable}</span>;
                const color = TONE_VARIABLES[tone - 1] ?? "--tone-neutral";
                return (
                  <span key={syllableIndex} className="pinyin-tone" style={{ color: `var(${color})` }}>
                    {syllable}
                  </span>
                );
              })}
            </span>
          );
        })}
      </span>
      {reportable && text.trim() ? (
        <ReportMistake exactText={reportText ?? text} />
      ) : null}
    </>
  );
}
