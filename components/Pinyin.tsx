import { ReportMistake } from "@/components/ReportMistake";

const TONE_OF: Record<string, 1 | 2 | 3 | 4> = {};
const MARKS: [string, string][] = [
  ["aeiouü", "āēīōūǖ"],
  ["aeiouü", "áéíóúǘ"],
  ["aeiouü", "ǎěǐǒǔǚ"],
  ["aeiouü", "àèìòùǜ"],
];
MARKS.forEach(([, chars], i) => {
  for (const ch of chars) {
    TONE_OF[ch] = (i + 1) as 1 | 2 | 3 | 4;
    TONE_OF[ch.toUpperCase()] = (i + 1) as 1 | 2 | 3 | 4;
  }
});

// One syllable: optional initial, vowels, optional final n / ng / r (only when not starting the next syllable).
const V = "aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ";
const SYLLABLE = new RegExp(
  `((?:zh|ch|sh|[bpmfdtnlgkhjqxrzcswy])?[${V}]+(?:ng(?![${V}])|n(?![${V}])|r(?![${V}]))?)`,
  "gi"
);

export function toneOf(syllable: string): number {
  for (const ch of syllable) if (TONE_OF[ch]) return TONE_OF[ch];
  return 5;
}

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
    // split() with a capture group keeps the syllables at the odd positions.
    const pieces = value.split(SYLLABLE);
    return pieces.map((piece, index) => {
      const tone = index % 2 === 1 ? toneOf(piece) : 5;
      if (index % 2 === 0) return <span key={index}>{piece}</span>;
      const colorVar = ["--tone-first", "--tone-second", "--tone-third", "--tone-fourth"][tone - 1] ?? "--tone-neutral";
      return <span key={index} className="pinyin-tone" style={{ color: `var(${colorVar})` }}>{piece}</span>;
    });
  };

  return (
    <span className={`align-middle font-bold text-[1.08em] ${className}`}>
      <span>
        {reportTarget
          ? text.split(/(\s+)/).map((word, index) => word.trim()
            ? (
              <span key={index} className="inline-flex items-center gap-0.5">
                <span>{renderToneText(word)}</span>
                <ReportMistake exactText={word} target={reportTarget} compact />
              </span>
            )
            : <span key={index}>{word}</span>)
          : renderToneText(text)}
      </span>
      {reportable && !reportTarget && text.trim() ? <ReportMistake exactText={reportText ?? text} compact /> : null}
    </span>
  );
}
