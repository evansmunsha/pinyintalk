"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { respondToPrivateChatInviteAction } from "@/app/actions/social";
import { Bi, ErrorBox } from "@/components/Bi";

export function PrivateChatInviteActions({ invitationId }: { invitationId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  function respond(accept: boolean) {
    setError("");
    start(async () => {
      const result = await respondToPrivateChatInviteAction({ invitationId, accept });
      if (result.ok) router.refresh();
      else setError(result.error);
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <button type="button" disabled={pending} onClick={() => respond(true)} className="min-h-11 rounded-xl bg-teal-700 px-4 text-white disabled:opacity-60">
          <Bi label={{ py: "jiēshòu", en: "Accept" }} />
        </button>
        <button type="button" disabled={pending} onClick={() => respond(false)} className="min-h-11 rounded-xl border border-stone-300 bg-white px-4 disabled:opacity-60">
          <Bi label={{ py: "jùjué", en: "Decline" }} />
        </button>
      </div>
      <ErrorBox message={error} />
    </div>
  );
}
