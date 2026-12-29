"use client";

import { useState } from "react";
import { Check, ChevronRight, Minus, X } from "lucide-react";
import { Bi } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { Pinyin } from "@/components/Pinyin";
import type { ToneFeedback as ToneFeedbackData } from "@/lib/tone-analysis";

const STATUS = {
  clear: { icon: Check, py: "Qīngchu", en: "Clear" },
  practice: { icon: X, py: "Zài liànxí", en: "Practise more" },
  unclear: { icon: Minus, py: "Tīng bu qīng", en: "Not heard clearly" },
} as const;

// The tone check of one spoken message: one tiny line under the message. A tap opens the details in the middle of the screen.
export function ToneFeedback({ feedback }: { feedback: ToneFeedbackData }) {
  const [open, setOpen] = useState(false);
  const { syllables } = feedback;
  const all = syllables.length;
  const clear = syllables.filter((item) => item.status === "clear").length;
  const practice = syllables.filter((item) => item.status === "practice").length;
  // Nothing was heard well enough to say something about the tones.
  const nothing = clear + practice === 0;
  const good = !nothing && clear === all;

  return (
    <>
      <button type="button" className="tone-line" data-practice={practice > 0 ? "" : undefined} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {good ? <Check size={14} className="tone-line-good" aria-hidden="true" /> : <span className="tone-line-dot" aria-hidden="true" />}
        <Bi label={{ py: "Shēngdiào", en: "Tone check" }} align="start" reportable={false} />
        {!nothing && <span className="tone-line-score" aria-label={`${clear} of ${all} clear`}>{clear}/{all}</span>}
        <ChevronRight size={14} aria-hidden="true" />
      </button>
      {open && (
        <Dialog centered title={{ py: "Shēngdiào fǎnkuì", en: "Tone feedback, AI estimate" }} onClose={() => setOpen(false)}>
          {nothing ? <Bi label={{ py: "Zhè cì tīng bu qīng shēngdiào", en: "The tones could not be heard clearly this time." }} align="start" reportable={false} /> : (
            <>
              <div className="tone-sum">
                <Bi label={{ py: `${clear} gè qīngchu, ${all - clear} gè yào zài liànxí`, en: `${clear} clear, ${all - clear} need work` }} align="start" reportable={false} />
                <p>{feedback.summary}</p>
              </div>
              <ul className="tone-rows thin-scroll" tabIndex={0} aria-label="Every syllable">
                {syllables.map((item, index) => {
                  const { icon: Icon, py, en } = STATUS[item.status];
                  return (
                    <li key={index} data-status={item.status}>
                      <Pinyin text={item.pinyin} className="font-semibold" />
                      <Bi label={{ py, en: item.status === "clear" ? en : item.tip || en }} align="start" reportable={false} />
                      <Icon size={18} aria-hidden="true" />
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          <div className="tone-warning"><Bi label={{ py: "Shuō de kuài, jiéguǒ kěnéng bù zhǔn", en: "Fast speech can make this estimate less exact." }} align="start" reportable={false} /></div>
        </Dialog>
      )}
    </>
  );
}
