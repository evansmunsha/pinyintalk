"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteConversationAction, deleteTurnAction } from "@/app/actions/conversations";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Thread, type TurnDTO } from "@/components/Thread";
import { T } from "@/lib/ui-text";
import { orNetworkError } from "@/lib/safe-action";

export function HistoryConversation({ id, turns }: { id: string; turns: TurnDTO[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const [confirmTurnId, setConfirmTurnId] = useState<string | null>(null);
  const [confirmConversation, setConfirmConversation] = useState(false);

  function removeTurn(turnId: string) {
    setConfirmTurnId(turnId);
  }

  function removeConversation() {
    setConfirmConversation(true);
  }

  function doDeleteTurn(turnId: string) {
    setConfirmTurnId(null);
    start(async () => {
      const res = await orNetworkError(deleteTurnAction(turnId));
      if (!res.ok) return setError(res.error);
      if (res.conversationDeleted) router.replace("/history");
      else router.refresh();
    });
  }

  function doDeleteConversation() {
    setConfirmConversation(false);
    start(async () => {
      const res = await orNetworkError(deleteConversationAction(id));
      if (!res.ok) return setError(res.error);
      router.replace("/history");
    });
  }

  return (
    <div className="space-y-5">
      {confirmTurnId && (
        <ConfirmDialog
          title={{ py: "Shānchú xiāoxi", en: "Delete message" }}
          message={{ py: "Shānchú zhè tiáo xiāoxi hé lùyīn?", en: "Delete this message and its recordings? This cannot be undone." }}
          confirmLabel={{ py: "Shānchú", en: "Delete" }}
          danger
          onConfirm={() => doDeleteTurn(confirmTurnId)}
          onCancel={() => setConfirmTurnId(null)}
        />
      )}
      {confirmConversation && (
        <ConfirmDialog
          title={{ py: "Shānchú duìhuà", en: "Delete conversation" }}
          message={{ py: "Shānchú zhège duìhuà hé suǒyǒu lùyīn?", en: "Delete this conversation and all its recordings? This cannot be undone." }}
          confirmLabel={{ py: "Shānchú", en: "Delete" }}
          danger
          onConfirm={doDeleteConversation}
          onCancel={() => setConfirmConversation(false)}
        />
      )}
      <div className="button-row">
        <Link href={`/mei?c=${id}`} className="button primary">
          <Bi label={T.continueConversation} />
        </Link>
        <button type="button" onClick={removeConversation} disabled={pending} className="button danger">
          <Bi label={T.deleteConversation} />
        </button>
      </div>
      <ErrorBox message={error} />
      <div className="stack"><Thread turns={turns} onDeleteTurn={removeTurn} /></div>
    </div>
  );
}
