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
        <button type="button" disabled={pending} onClick={() => respond(true)} className="button primary">
          <Bi label={{ py: "Jiēshòu", en: "Accept" }} reportable={false} />
        </button>
        <button type="button" disabled={pending} onClick={() => respond(false)} className="button">
          <Bi label={{ py: "Jùjué", en: "Decline" }} reportable={false} />
        </button>
      </div>
      <ErrorBox message={error} />
    </div>
  );
}
