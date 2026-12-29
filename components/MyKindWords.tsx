"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { changeMyKindWordAction } from "@/app/actions/feedback";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Help } from "@/components/Help";
import { PinyinText } from "@/components/PinyinText";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";

type Word = { id: string; text: string; mayShow: boolean; onFirstPage: boolean };
const REMOVE = { py: "Shānchú", en: "Delete" };

// Under Send feedback: the kind words this person wrote, with a button to take them off the first page.
export function MyKindWords({ words }: { words: Word[] }) {
  const router = useRouter();
  const [asking, setAsking] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  if (words.length === 0) return null;

  function change(id: string, action: "take-off" | "delete") {
    setAsking(null);
    setError("");
    start(async () => {
      const result = await orNetworkError(changeMyKindWordAction({ id, action }));
      if (!result.ok) return setError(result.error);
      showToast({ type: "success", ...(action === "delete" ? { py: "Yǐ shānchú", en: "Deleted" } : { py: "Yǐ cóng shǒuyè ná xiàlái", en: "Your words are not on the first page any more" }) });
      router.refresh();
    });
  }

  return (
    <section className="card form-stack" id="kind-words">
      <h2><Bi label={{ py: "Wǒ gǔlì de huà", en: "My kind words" }} reportable={false} /></h2>
      <Help label={{ py: "Nǐ suíshí kěyǐ bǎ tāmen ná xiàlái", en: "You can take them off the first page at any time." }} />
      {words.map((word) => (
        <div key={word.id} className="form-stack">
          <p className="app-quote whitespace-pre-wrap"><PinyinText text={word.text} /></p>
          <Help label={word.onFirstPage ? { py: "Xiànzài zài shǒuyè shàng", en: "On the first page now." } : word.mayShow ? { py: "Děngdài guǎnlǐyuán", en: "Not on the first page. The admin may put it there." } : { py: "Bú zài shǒuyè shàng", en: "Not on the first page. Only the admin can read it." }} />
          <div className="form-actions">
            {word.mayShow && <button type="button" className="button" disabled={pending} onClick={() => change(word.id, "take-off")}><Bi label={{ py: "Cóng shǒuyè ná xiàlái", en: "Do not show it" }} reportable={false} /></button>}
            <button type="button" className="button danger" disabled={pending} onClick={() => setAsking(word.id)}><Bi label={REMOVE} reportable={false} /></button>
          </div>
        </div>
      ))}
      <ErrorBox message={error} />
      {asking && <ConfirmDialog title={REMOVE} message={{ py: "Yào shānchú zhèxiē huà ma?", en: "These words will be removed for good." }} confirmLabel={REMOVE} danger onCancel={() => setAsking(null)} onConfirm={() => change(asking, "delete")} />}
    </section>
  );
}
