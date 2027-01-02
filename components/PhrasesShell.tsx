"use client";

import { useState } from "react";
import { Help } from "@/components/Help";
import { Bi } from "@/components/Bi";
import { PhraseForm } from "@/components/PhraseForm";
import { PhraseList } from "@/components/PhraseList";
import type { PhraseDTO } from "@/lib/types";
import { T } from "@/lib/ui-text";

// Thin shell: owns the add-form toggle so the button in the header can open and close it.
// PhraseForm and PhraseList handle all real database actions.
export function PhrasesShell({
  phrases,
}: {
  phrases: PhraseDTO[];
}) {
  const [adding, setAdding] = useState(false);

  return (
    <section className="pt-phrases" aria-labelledby="phrases-title">
      {/* Header: title on left, Add button on right */}
      <div className="pt-phrases-head">
        <div className="pt-phrases-heading">
          <h1 id="phrases-title">
            <Bi label={T.myPhrases} align="start" />
          </h1>
          <Help label={{ py: "Nǐ bǎocún de duǎnyǔ, diǎn yí xià jiù néng tīng", en: "The phrases you saved. Tap the arrow to hear one." }} />
        </div>
        <div className="pt-phrases-action">
          <button
            type="button"
            className="button primary"
            aria-expanded={adding}
            onClick={() => setAdding((v) => !v)}
          >
            <Bi label={T.addPhrase} reportable={false} />
          </button>
        </div>
      </div>

      {/* Inline add form — appears when the button is pressed */}
      {adding && (
        <div className="card pt-phrase-form">
          <PhraseForm existing={phrases.map((p) => p.pinyin)} />
        </div>
      )}

      {/* Search + phrase grid — wired to real update/delete actions */}
      <PhraseList phrases={phrases} />
    </section>
  );
}
