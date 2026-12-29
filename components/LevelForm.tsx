"use client";

import { useId, useState, useTransition } from "react";
import { updateCommunityProfileAction } from "@/app/actions/community-roles";
import { Bi, ErrorBox } from "@/components/Bi";
import { Help } from "@/components/Help";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { T } from "@/lib/ui-text";

// Chooses the learner's own level. The server allows a change once every 60 days.
export function LevelForm({ role, lockedUntil }: { role: string; /** The day a change is possible again, already written as text. */ lockedUntil: string | null }) {
  const id = useId();
  const [level, setLevel] = useState(role);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function save(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    start(async () => {
      const result = await orNetworkError(updateCommunityProfileAction({ role: level }));
      if (!result.ok) return setError(result.error);
      showToast({ type: "success", py: "Bǎocún le", en: "Saved" });
    });
  }

  return (
    <form onSubmit={save} className="form-stack">
      <div className="form-field">
        <label htmlFor={id}><Bi label={{ py: "Nǐ de shuǐpíng", en: "Your level" }} reportable={false} /></label>
        <select id={id} value={level} onChange={(event) => setLevel(event.target.value)} disabled={pending || lockedUntil !== null}>
          <option value="beginner">Chūjí — Beginner</option>
          <option value="learner">Xuéxí zhě — Learner</option>
          <option value="advanced">Jìnjí — Advanced</option>
        </select>
      </div>
      <ErrorBox message={error} />
      {!lockedUntil && <Help label={{ py: "Měi liùshí tiān kěyǐ gǎi yí cì", en: "You can change it once every 60 days." }} />}
      {lockedUntil
        ? <Help label={{ py: "Yǐhòu kěyǐ zài gǎi", en: `You can change your level again after ${lockedUntil}.` }} />
        : <button className="button" disabled={pending || level === role}><Bi label={pending ? { py: "Zhèngzài bǎocún", en: "Saving…" } : T.save} reportable={false} /></button>}
    </form>
  );
}
