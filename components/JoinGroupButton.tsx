"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { joinCommunityGroupAction, leaveCommunityGroupAction } from "@/app/actions/community-groups";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { GROUP, type Label } from "@/lib/ui-text";

// The one place to join or leave a group. The person who made the group sees a line, because a group needs its teacher.
export function JoinGroupButton({ groupId, isMember, isOwner, joinLabel = GROUP.join }: { groupId: string; isMember: boolean; isOwner: boolean; joinLabel?: Label }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [asking, setAsking] = useState(false);

  function change(action: typeof joinCommunityGroupAction, onDone?: () => void) {
    setAsking(false);
    setError("");
    start(async () => {
      const result = await orNetworkError(action(groupId));
      if (!result.ok) return setError(result.error);
      onDone?.();
      router.refresh();
    });
  }

  if (isOwner) return <p className="text-help"><Bi label={GROUP.owner} align="start" /></p>;
  return (
    <div>
      {isMember ? (
        <div className="form-actions">
          <p className="text-help text-teal-800"><Bi label={GROUP.joined} align="start" /></p>
          <button type="button" disabled={pending} className="button" onClick={() => setAsking(true)}>
            <LogOut size={16} aria-hidden="true" />
            <Bi label={pending ? GROUP.leaving : GROUP.leave} reportable={false} />
          </button>
        </div>
      ) : (
        <button type="button" disabled={pending} onClick={() => change(joinCommunityGroupAction)} className="button primary">
          <Bi label={pending ? GROUP.joining : joinLabel} reportable={false} />
        </button>
      )}
      <ErrorBox message={error} />
      {asking && (
        <ConfirmDialog
          title={GROUP.leaveAsk}
          message={GROUP.leaveHelp}
          confirmLabel={GROUP.leaveNow}
          onCancel={() => setAsking(false)}
          onConfirm={() => change(leaveCommunityGroupAction, () => showToast({ type: "success", ...GROUP.left }))}
        />
      )}
    </div>
  );
}
