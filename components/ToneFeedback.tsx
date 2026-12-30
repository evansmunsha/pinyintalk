"use client";

import { useState } from "react";
import { Check, ChevronRight, Minus, TriangleAlert } from "lucide-react";
import { Bi } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { Pinyin } from "@/components/Pinyin";
import type { ToneFeedback as ToneFeedbackData, ToneRow } from "@/lib/tone-analysis";

const TONE = ["", "dì-yī shēng", "dì-èr shēng", "dì-sān shēng", "dì-sì shēng", "qīngshēng"];
const toneName = (tone: number) => (tone === 5 ? "a light tone" : `tone ${tone}`);

// What one syllable was, and what it should be.
function rowWords({ status, heardTone, rightTone, tip }: ToneRow) {
  if (status === "clear") return { py: "Qīngchu", en: "Clear" };
  if (status === "unclear") return { py: "Bú quèdìng", en: "Not sure" };
  return { py: `Nǐ shuō ${TONE[heardTone]}, yīnggāi shì ${TONE[rightTone]}`, en: `You said ${toneName(heardTone)}, it should be ${toneName(rightTone)}.${tip ? ` ${tip}` : ""}` };
}

// The tone check of one spoken message: one tiny line under the message. A tap opens the details in the middle of the screen.
// When the words themselves are not sure, it says "May be misheard" and never gives a score. "Say it" uses the same line and popup.
export function ToneFeedback({ feedback }: { feedback: ToneFeedbackData }) {
  const [open, setOpen] = useState(false);
  const { syllables, misheard = false } = feedback;
  const clear = syllables.filter((item) => item.status === "clear").length;
  const practice = syllables.filter((item) => item.status === "practice").length;
  // Syllables that were not heard well are not in the score.
  const all = clear + practice;
  const nothing = all === 0;

  return (
    <>
      <button type="button" className="tone-line" data-practice={practice > 0 || misheard ? "" : undefined} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {misheard ? <TriangleAlert size={14} aria-hidden="true" /> : !nothing && practice === 0 ? <Check size={14} className="tone-line-good" aria-hidden="true" /> : <span className="tone-line-dot" aria-hidden="true" />}
        <Bi label={misheard ? { py: "Kěnéng tīngcuò le", en: "May be misheard" } : { py: "Shēngdiào", en: "Tone check" }} align="start" reportable={false} />
        {!nothing && !misheard && <span className="tone-line-score" aria-label={`${clear} of ${all} clear`}>{clear}/{all}</span>}
        <ChevronRight size={14} aria-hidden="true" />
      </button>
      {open && (
        <Dialog centered title={misheard ? { py: "Kěnéng tīngcuò le", en: "May be misheard" } : { py: "Shēngdiào fǎnkuì", en: "Tone feedback, AI estimate" }} onClose={() => setOpen(false)}>
          {misheard ? <Bi label={{ py: "Zhèxiē cí bú tài quèdìng, suǒyǐ méiyǒu shēngdiào fēnshù", en: "These words are not sure, so there is no tone score. Say it again, a little slower and close to the phone." }} align="start" reportable={false} />
            : nothing ? <Bi label={{ py: "Zhè cì tīng bu qīng shēngdiào", en: "The tones could not be heard clearly this time." }} align="start" reportable={false} /> : (
            <>
              <div className="tone-sum">
                <Bi label={{ py: `${clear} gè qīngchu, ${practice} gè yào zài liànxí`, en: `${clear} clear, ${practice} need work` }} align="start" reportable={false} />
                {feedback.summary && <p>{feedback.summary}</p>}
              </div>
              <ul className="tone-rows thin-scroll" tabIndex={0} aria-label="Every syllable">
                {syllables.map((item, index) => (
                  <li key={index} data-status={item.status}>
                    <Pinyin text={item.pinyin} reportable={false} className="font-semibold" />
                    <Bi label={rowWords(item)} align="start" reportable={false} />
                    {item.status === "clear" ? <Check size={18} aria-hidden="true" /> : item.status === "practice" ? <span className="tone-row-dot" aria-hidden="true" /> : <Minus size={18} aria-hidden="true" />}
                  </li>
                ))}
              </ul>
            </>
          )}
          {!misheard && <div className="tone-warning"><Bi label={{ py: "Shuō de kuài, jiéguǒ kěnéng bù zhǔn", en: "Fast speech can make this estimate less exact." }} align="start" reportable={false} /></div>}
        </Dialog>
      )}
    </>
  );
}
