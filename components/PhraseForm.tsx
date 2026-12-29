"use client";

import { useId, useState, useTransition } from "react";
import { addPhraseAction } from "@/app/actions/phrases";
import { Bi, ErrorBox } from "@/components/Bi";
import { ToneTextInput } from "@/components/ToneTextInput";
import { STARTER_PHRASES } from "@/lib/data/starterPhrases";
import { T } from "@/lib/ui-text";
import { orNetworkError } from "@/lib/safe-action";

// Add-one-phrase form plus tap-to-add starter phrases.
export function PhraseForm({ existing, showStarters }: { existing: string[]; showStarters?: boolean }) {
  const [pinyin, setPinyin] = useState("");
  const [meaning, setMeaning] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const [added, setAdded] = useState<string[]>([]);
  const pinyinInputId = useId();
  const meaningInputId = useId();
  const have = new Set([...existing, ...added].map((p) => p.toLowerCase()));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    start(async () => {
      const res = await orNetworkError(addPhraseAction({ pinyin, meaning }));
      if (res.ok) {
        setAdded((a) => [...a, pinyin]);
        setPinyin("");
        setMeaning("");
      } else setError(res.error);
    });
  }

  function addStarter(p: (typeof STARTER_PHRASES)[number]) {
    start(async () => {
      const res = await orNetworkError(addPhraseAction(p));
      if (res.ok) setAdded((a) => [...a, p.pinyin]);
      else setError(res.error);
    });
  }

  const input = "min-h-12 w-full border border-stone-300 bg-white px-3 text-section";
  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="space-y-3">
        <div className="block">
          <label htmlFor={pinyinInputId}>
            <Bi label={T.phraseInPinyin} align="start" className="mb-1" />
          </label>
          <ToneTextInput
            value={pinyin}
            onChange={setPinyin}
            inputProps={{ id: pinyinInputId, className: input, placeholder: "nǐ hǎo", autoCapitalize: "none" }}
          />
        </div>
        <div className="block">
          <label htmlFor={meaningInputId}>
            <Bi label={T.meaning} align="start" className="mb-1" />
          </label>
          <ToneTextInput
            value={meaning}
            onChange={setMeaning}
            inputProps={{ id: meaningInputId, className: input, placeholder: "hello" }}
          />
        </div>
        <ErrorBox message={error} />
        <button disabled={pending} className="min-h-12 w-full bg-teal-600 text-section text-white disabled:opacity-60" style={{ borderRadius: "8px" }}>
          <Bi label={T.add} />
        </button>
      </form>

      {showStarters && (
        <section>
          <h2 className="mb-2 text-stone-700"><Bi label={T.quickAdd} align="start" /></h2>
          <div className="flex flex-wrap gap-2">
            {STARTER_PHRASES.map((p) => {
              const done = have.has(p.pinyin.toLowerCase());
              return (
                <button key={p.pinyin} type="button" disabled={done || pending} onClick={() => addStarter(p)}
                  className={`min-h-11 border px-4 text-left ${done ? "border-teal-200 bg-teal-50 text-teal-700" : "border-stone-300 bg-white"}`}
                  style={{ borderRadius: "8px" }}>
                  <Bi label={{ py: `${done ? "✓" : "+"} ${p.pinyin}`, en: p.meaning }} align="start" />
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
