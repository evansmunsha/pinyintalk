"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { answerFollowRequestAction } from "@/app/actions/social";
import { Bi, ErrorBox } from "@/components/Bi";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";

// Accept and Decline for one follow request. The other person is told only about a yes.
export function FollowRequestButtons({ requesterId }: { requesterId: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function answer(accept: boolean) {
    setError("");
    start(async () => {
      const result = await orNetworkError(answerFollowRequestAction({ requesterId, accept }));
      if (!result.ok) return setError(result.error);
      showToast({ type: "success", ...(accept ? { py: "Yǐ jiēshòu", en: "Accepted. This person follows you now." } : { py: "Yǐ jùjué", en: "Request removed" }) });
      router.refresh();
    });
  }

  return (
    <>
      <div className="form-actions">
        <button type="button" className="button primary" disabled={pending} onClick={() => answer(true)}><Check size={16} aria-hidden="true" /><Bi label={{ py: "Jiēshòu", en: "Accept" }} reportable={false} /></button>
        <button type="button" className="button" disabled={pending} onClick={() => answer(false)}><X size={16} aria-hidden="true" /><Bi label={{ py: "Jùjué", en: "Decline" }} reportable={false} /></button>
      </div>
      <ErrorBox message={error} />
    </>
  );
}
