"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { respondToPrivateChatInviteAction } from "@/app/actions/social";
import { Bi, ErrorBox } from "@/components/Bi";
import { orNetworkError } from "@/lib/safe-action";

export function PrivateChatInviteActions({ invitationId }: { invitationId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  function respond(accept: boolean) {
    setError("");
    start(async () => {
      const result = await orNetworkError(respondToPrivateChatInviteAction({ invitationId, accept }));
      if (result.ok) router.refresh();
      else setError(result.error);
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <button type="button" disabled={pending} onClick={() => respond(true)} className="min-h-11 rounded-lg bg-teal-700 px-4 text-white disabled:opacity-60">
          <Bi label={{ py: "Jiēshòu", en: "Accept" }} />
        </button>
        <button type="button" disabled={pending} onClick={() => respond(false)} className="min-h-11 rounded-lg border border-stone-300 bg-white px-4 disabled:opacity-60">
          <Bi label={{ py: "Jùjué", en: "Decline" }} />
        </button>
      </div>
      <ErrorBox message={error} />
    </div>
  );
}
