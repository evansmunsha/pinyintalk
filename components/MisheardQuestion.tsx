"use client";

import { Check, Mic } from "lucide-react";
import { Bi } from "@/components/Bi";

// Under words that Mei is not sure about. She does not answer before the learner says yes.
export function MisheardQuestion({ busy, onYes, onAgain }: { busy: boolean; onYes: () => void; onAgain: () => void }) {
  return (
    <div className="misheard" role="status">
      <Bi label={{ py: "Wǒ kěnéng tīngcuò le. Nǐ shuō de shì zhège ma?", en: "I may have misheard. Is this what you said?" }} reportable={false} />
      <div className="misheard-buttons">
        <button type="button" className="button primary" disabled={busy} onClick={onYes}><Check size={18} aria-hidden="true" /><Bi label={{ py: "Duì", en: "Yes" }} reportable={false} /></button>
        <button type="button" className="button" disabled={busy} onClick={onAgain}><Mic size={18} aria-hidden="true" /><Bi label={{ py: "Zài shuō yí cì", en: "Say it again" }} reportable={false} /></button>
      </div>
    </div>
  );
}
