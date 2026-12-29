import { Lightbulb } from "lucide-react";
import { Bi } from "@/components/Bi";
import { Pinyin } from "@/components/Pinyin";
import { PinyinText } from "@/components/PinyinText";
import { ReportMistake } from "@/components/ReportMistake";
import { detectHints } from "@/lib/hints";
import { T } from "@/lib/ui-text";

// Collapsible hint cards for a phrase (matched from its pinyin).
// The words of the hints are in lib/data/hints.ts, in pinyin and English.
export function HintCards({ pinyin }: { pinyin: string }) {
  const hints = detectHints(pinyin);
  if (!hints.length) return null;
  return (
    <div className="mt-3 space-y-2">
      {hints.map((h) => (
        <details key={h.key} className="rounded-lg bg-amber-50 p-3 text-amber-950">
          <summary className="flex min-h-11 cursor-pointer items-center gap-2">
            <Lightbulb size={18} className="shrink-0" aria-hidden="true" />
            <Bi label={{ py: `${T.hint.py}: ${h.titlePinyin}`, en: `${T.hint.en}: ${h.title}` }} align="start" />
          </summary>
          <div className="mt-1"><Bi label={{ py: h.bodyPinyin, en: h.body }} reportable={false} /></div>
          <ul className="mt-2 space-y-2">
            {h.examples.map((e) => (
              <li key={e.pinyin}>
                <span className="block text-section font-semibold">
                  <Pinyin text={e.pinyin} reportText={`${e.pinyin}\n${e.english}`} />
                </span>
                <span className="block text-help text-amber-800"><PinyinText text={e.english} /></span>
              </li>
            ))}
          </ul>
          <div className="mt-2">
            <ReportMistake exactText={`${h.titlePinyin}\n${h.title}\n${h.bodyPinyin}\n${h.body}\n${h.examples.map((example) => `${example.pinyin}: ${example.english}`).join("\n")}`} />
          </div>
        </details>
      ))}
    </div>
  );
}
