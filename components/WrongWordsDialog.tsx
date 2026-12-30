"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { Bi } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { ToneTextInput } from "@/components/ToneTextInput";
import { T } from "@/lib/ui-text";

export const NOT_WHAT_I_SAID = { py: "Wǒ shuō de bú shì zhège", en: "That is not what I said" };

// The learner types what they really said, with the tone keyboard.
export function WrongWordsDialog({ heard, onSend, onClose }: { /** The words that were heard. They stand in the box, so one wrong word is quick to change. */ heard: string; onSend: (said: string) => void; onClose: () => void }) {
  const [said, setSaid] = useState(heard.replace(/…/g, "").replace(/\s+/g, " ").trim());
  return (
    <Dialog title={NOT_WHAT_I_SAID} onClose={onClose}>
      <form className="form-stack" onSubmit={(event) => { event.preventDefault(); if (said.trim()) onSend(said.trim()); }}>
        <Bi label={{ py: "Xiě xià nǐ shuō de huà", en: "Write what you really said, in pinyin." }} reportable={false} />
        <ToneTextInput value={said} onChange={setSaid} inputProps={{ maxLength: 200, "aria-label": "What you said, in pinyin", className: "field-input", autoCapitalize: "none", autoComplete: "off", spellCheck: false }} />
        <div className="app-dialog-actions">
          <button type="button" className="button" onClick={() => setSaid("")} disabled={!said}><Bi label={{ py: "Qīngkōng", en: "Clear" }} reportable={false} /></button>
          <button type="submit" className="button primary" disabled={!said.trim()}><Send size={16} aria-hidden="true" /><Bi label={T.send} reportable={false} /></button>
        </div>
      </form>
    </Dialog>
  );
}
