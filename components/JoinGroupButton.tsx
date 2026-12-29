"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { joinCommunityGroupAction } from "@/app/actions/community-groups";
import { Bi, ErrorBox } from "@/components/Bi";
import { orNetworkError } from "@/lib/safe-action";

// Joins a group, or says that you are in it already.
export function JoinGroupButton({ groupId, isMember }: { groupId: string; isMember: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  if (isMember) return <p className="text-help text-teal-800"><Bi label={{ py: "Nǐ yǐ jiārù", en: "You joined this group" }} align="start" /></p>;
  return (
    <div>
      <button type="button" disabled={pending} onClick={() => start(async () => {
        setError("");
        const result = await orNetworkError(joinCommunityGroupAction(groupId));
        if (result.ok) router.refresh();
        else setError(result.error);
      })} className="button primary">
        <Bi label={{ py: pending ? "Zhèngzài jiārù" : "Jiārù xiǎozǔ", en: pending ? "Joining…" : "Join group" }} />
      </button>
      <ErrorBox message={error} />
    </div>
  );
}
