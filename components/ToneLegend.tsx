import { Bi } from "@/components/Bi";
import { BadgeKey } from "@/components/CommunityRoleBadge";
import { FeedbackButton } from "@/components/FeedbackButton";
import { Pinyin } from "@/components/Pinyin";
import { TONE_EXAMPLES } from "@/lib/tone-colors";

// The help menu at the top: tone colours, what the badges mean, and the button to send feedback.
export function ToneLegend() {
  return (
    <details className="relative z-30">
      <summary
        aria-label="Help: tone colours, badges and feedback"
        title="Help"
        className="flex h-11 w-11 cursor-pointer list-none items-center justify-center border border-stone-300 bg-white text-section font-semibold text-stone-700 shadow-sm"
        style={{ borderRadius: "8px" }}
      >
        <span aria-hidden>?</span>
      </summary>
      <div className="help-menu">
        <Bi label={{ py: "Shēngdiào yánsè", en: "Pinyin tone colours" }} reportable={false} />
        <ul className="space-y-1.5">
          {TONE_EXAMPLES.map((example) => (
            <li key={example.tone} className="flex items-center justify-between gap-3 text-help">
              <Pinyin text={example.pinyin} />
              <Bi label={{ py: example.namePinyin, en: example.name }} reportable={false} />
            </li>
          ))}
        </ul>
        <Bi label={{ py: "Biāozhì de yìsi", en: "What the badges mean" }} reportable={false} />
        <BadgeKey />
        <div className="help-menu-row">
          <Bi label={{ py: "Fāsòng fǎnkuì", en: "Send feedback" }} reportable={false} />
          <FeedbackButton />
        </div>
      </div>
    </details>
  );
}
