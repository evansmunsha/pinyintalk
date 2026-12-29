import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import { Pinyin } from "@/components/Pinyin";
import type { ToneFeedback as ToneFeedbackData } from "@/lib/tone-analysis";

const STATUS_LABELS = {
  clear: { text: { py: "Qīngchu", en: "Clear" }, style: "bg-emerald-100 text-emerald-800" },
  practice: { text: { py: "Zài liànxí", en: "Practise more" }, style: "bg-amber-100 text-amber-900" },
  unclear: { text: { py: "Tīng bu qīng", en: "Unclear" }, style: "bg-stone-200 text-stone-700" },
} as const;

export function ToneFeedback({ feedback }: { feedback: ToneFeedbackData }) {
  return (
    <section className="space-y-2 rounded-lg border border-stone-200 bg-stone-50 p-3" aria-label="Tone feedback">
      <Bi label={{ py: "Shēngdiào fǎnkuì", en: "Tone feedback · AI estimate" }} align="start" />
      <p className="text-help text-stone-700">{feedback.summary}</p>
      {feedback.syllables.length > 0 && (
        <ul className="space-y-2">
          {feedback.syllables.map((item, index) => {
            const status = STATUS_LABELS[item.status];
            return (
              <li key={`${item.pinyin}-${index}`} className="flex flex-wrap items-center gap-2 text-help">
                <Pinyin text={item.pinyin} className="font-semibold" />
                <span className={`rounded-lg px-2 py-0.5 text-small ${status.style}`}><Bi label={status.text} reportable={false} /></span>
                {item.tip && <span className="text-stone-600">{item.tip}</span>}
              </li>
            );
          })}
        </ul>
      )}
      <Help label={{ py: "Shuō de kuài, jiéguǒ kěnéng bù zhǔn", en: "Fast speech can make this estimate less exact." }} />
    </section>
  );
}
