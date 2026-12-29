"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Check } from "lucide-react";
import { Bi, ErrorBox } from "@/components/Bi";
import { Help } from "@/components/Help";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import type { Label } from "@/lib/ui-text";

export type Choice = { key: string; label: Label; help: Label };

// One privacy question with its answers in clear words. The chosen answer has a check mark.
// A tap saves at once. When saving fails, the old answer is chosen again.
export function ChoiceCard({ title, help, choices, initial, onSave, id, children }: {
  title: Label;
  help: Label;
  choices: Choice[];
  initial: string;
  onSave: (key: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  id?: string;
  /** More about the chosen answer. */
  children?: (chosen: string) => ReactNode;
}) {
  const [saved, setSaved] = useState(initial);
  const [wanted, setWanted] = useState(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const chosen = pending ? wanted : saved;

  function choose(key: string) {
    if (pending || key === saved) return;
    setError("");
    setWanted(key);
    start(async () => {
      const result = await orNetworkError(onSave(key));
      if (!result.ok) return setError(result.error);
      setSaved(key);
      showToast({ type: "success", py: "Bǎocún le", en: `Saved: ${choices.find((item) => item.key === key)?.label.en}` });
    });
  }

  return (
    <section className="card form-stack" id={id}>
      <h2><Bi label={title} reportable={false} /></h2>
      <Help label={help} />
      <p className="choice-now" role="status"><Bi label={{ py: `Xiànzài: ${choices.find((item) => item.key === chosen)?.label.py ?? ""}`, en: `Now: ${choices.find((item) => item.key === chosen)?.label.en ?? ""}` }} align="start" reportable={false} /></p>
      <div className="choice-list" role="group" aria-label={title.en}>
        {choices.map((item) => (
          <button key={item.key} type="button" className="choice-row" aria-pressed={chosen === item.key} disabled={pending} onClick={() => choose(item.key)}>
            <span className="choice-mark" aria-hidden="true">{chosen === item.key && <Check size={16} />}</span>
            <span><Bi label={item.label} reportable={false} /><Help label={item.help} /></span>
          </button>
        ))}
      </div>
      <ErrorBox message={error} />
      {children?.(chosen)}
    </section>
  );
}
