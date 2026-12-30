"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { answerAgeLockAction } from "@/app/actions/age-lock";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";

const CLEAR = { py: "Jiěkāi zhànghào", en: "Clear the lock" };
const KEEP = { py: "Bǎochí suǒ shàng", en: "Keep the lock" };

// The two answers of the admin about an age lock. Both ask once.
export function AgeLockButtons({ userId, name, waiting }: { userId: string; name: string; /** An appeal waits. Without one there is nothing to keep. */ waiting: boolean }) {
  const router = useRouter();
  const [asking, setAsking] = useState<"clear" | "keep" | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function answer(clear: boolean) {
    setAsking(null);
    setError("");
    start(async () => {
      const result = await orNetworkError(answerAgeLockAction({ userId, clear }));
      if (!result.ok) return setError(result.error);
      showToast({ type: "success", py: "Wánchéng le", en: "Done" });
      router.refresh();
    });
  }

  return (
    <>
      <div className="form-actions">
        <button type="button" className="button primary" disabled={pending} onClick={() => setAsking("clear")}><Bi label={CLEAR} reportable={false} /></button>
        {waiting && <button type="button" className="button" disabled={pending} onClick={() => setAsking("keep")}><Bi label={KEEP} reportable={false} /></button>}
      </div>
      <ErrorBox message={error} />
      {asking === "clear" && <ConfirmDialog title={CLEAR} message={{ py: "Zhège rén kěyǐ mǎshàng zài yòng", en: `Do you believe that ${name} is 18 or older? The account works again at once.` }} confirmLabel={CLEAR} onCancel={() => setAsking(null)} onConfirm={() => answer(true)} />}
      {asking === "keep" && <ConfirmDialog title={KEEP} message={{ py: "Zhànghào hái shì suǒ shàng de, dào shíjiān huì shānchú", en: `The account of ${name} stays locked and is removed when its days are over. The person sees your answer.` }} confirmLabel={KEEP} onCancel={() => setAsking(null)} onConfirm={() => answer(false)} />}
    </>
  );
}
