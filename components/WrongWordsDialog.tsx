"use client";

import { useState } from "react";
import { GitCompareArrows, Send } from "lucide-react";
import { Bi } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { Help } from "@/components/Help";
import { ToneTextInput } from "@/components/ToneTextInput";
import { T } from "@/lib/ui-text";

export const NOT_WHAT_I_SAID = { py: "Wǒ shuō de bú shì zhège", en: "That is not what I said" };

// The learner types what they really said, with the tone keyboard. In Talk with Mei the words are sent, and she answers them.
// In Say it nothing is sent: the same page only compares the tones ("compare").
export function WrongWordsDialog({ heard, max, compare = false, onSend, onClose }: {
  /** The words that were heard. They stand in the box, so one wrong word is quick to change. */
  heard: string;
  /** The most characters. A longer text can be typed and is never cut, but the button waits. */
  max: number;
  compare?: boolean;
  onSend: (said: string) => void;
  onClose: () => void;
}) {
  const [said, setSaid] = useState(heard.replace(/…/g, "").replace(/\s+/g, " ").trim());
  const words = said.trim();
  const over = words.length - max;
  return (
    <Dialog title={NOT_WHAT_I_SAID} onClose={onClose}>
      <form className="form-stack" onSubmit={(event) => { event.preventDefault(); if (words && over <= 0) onSend(words); }}>
        {compare && <Help label={{ py: "Zhǐ zài zhège yèmiàn shàng. Zhǐ gàosu nǐ nǎxiē shēngdiào bù yíyàng", en: "This stays on this page. It only shows which tones are different." }} />}
        <Bi label={{ py: "Xiě xià nǐ shuō de huà", en: "Write what you really said, in pinyin." }} reportable={false} />
        <ToneTextInput
          as="textarea"
          grow
          value={said}
          onChange={setSaid}
          inputProps={{ rows: 3, "aria-label": "What you said, in pinyin", "aria-invalid": over > 0, className: "field-input", autoCapitalize: "none", autoComplete: "off", spellCheck: false }}
          belowInput={<small className="form-count">{words.length} / {max}</small>}
        />
        {over > 0 && <div role="alert"><Bi label={{ py: `Tài cháng le. Qǐng shānchú ${over} gè zìmǔ`, en: `Too long. Remove ${over} ${over === 1 ? "character" : "characters"}, then the button works.` }} reportable={false} /></div>}
        <div className="app-dialog-actions">
          <button type="button" className="button" onClick={() => setSaid("")} disabled={!said}><Bi label={{ py: "Qīngkōng", en: "Clear" }} reportable={false} /></button>
          <button type="submit" className="button primary" disabled={!words || over > 0}>
            {compare ? <><GitCompareArrows size={18} aria-hidden="true" /><Bi label={{ py: "Bǐjiào", en: "Compare" }} reportable={false} /></> : <><Send size={16} aria-hidden="true" /><Bi label={T.send} reportable={false} /></>}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
