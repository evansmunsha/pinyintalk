"use client";

import { useState, useTransition } from "react";
import { setEnglishAfterAction } from "@/app/actions/settings";
import { ErrorBox } from "@/components/Bi";
import { Help } from "@/components/Help";
import { SwitchRow } from "@/components/SwitchRow";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { T } from "@/lib/ui-text";

// "English after Chinese", under Settings, Voice.
export function EnglishAfterToggle({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function change(next: boolean) {
    setError("");
    setOn(next);
    start(async () => {
      const result = await orNetworkError(setEnglishAfterAction(next));
      if (result.ok) return showToast({ type: "success", py: "Bǎocún le", en: "Saved" });
      setOn(!next);
      setError(result.error);
    });
  }

  return (
    <section className="card form-stack" aria-label="English after Chinese">
      <SwitchRow label={T.englishAfter} on={on} disabled={pending} onChange={change} />
      <Help label={on ? { py: "Xiān tīng Zhōngwén, zài tīng Yīngwén", en: "You hear the Chinese, then the English." } : { py: "Zhǐ tīng Zhōngwén", en: "You hear only the Chinese." }} />
      <ErrorBox message={error} />
    </section>
  );
}
