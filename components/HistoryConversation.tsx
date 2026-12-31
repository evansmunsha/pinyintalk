"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { Check, EllipsisVertical, MessageSquareX, Trash2 } from "lucide-react";
import { deleteConversationAction, deleteTurnAction } from "@/app/actions/conversations";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Dialog } from "@/components/Dialog";
import { Thread, type TurnDTO } from "@/components/Thread";
import { T } from "@/lib/ui-text";
import { orNetworkError } from "@/lib/safe-action";

// One old talk with Mei, for reading. The page scrolls as a whole. On top is one row: Back, the day, and the three dots with
// everything about deleting. The one main button, Continue, stays at the bottom above the menu with the icons.
export function HistoryConversation({ id, turns, englishAfter, children }: { id: string; turns: TurnDTO[]; /** Settings, Voice: "English after Chinese". */ englishAfter: boolean; /** Back and the title. */ children: ReactNode }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const [confirmTurnId, setConfirmTurnId] = useState<string | null>(null);
  const [confirmConversation, setConfirmConversation] = useState(false);
  const [menu, setMenu] = useState(false);
  // Only after "Delete single messages" in the menu each answer shows its Delete button.
  const [choosing, setChoosing] = useState(false);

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
    <>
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
      {menu && (
        <Dialog title={{ py: "Zhège duìhuà", en: "This conversation" }} onClose={() => setMenu(false)}>
          <div className="app-dialog-stack">
            <button type="button" className="button" onClick={() => { setMenu(false); setChoosing(!choosing); }}>
              {choosing ? <Check size={18} aria-hidden="true" /> : <MessageSquareX size={18} aria-hidden="true" />}
              <Bi label={choosing ? { py: "Bù shān le", en: "Stop deleting messages" } : { py: "Shānchú dān tiáo xiāoxi", en: "Delete single messages" }} reportable={false} />
            </button>
            <button type="button" className="button danger" onClick={() => { setMenu(false); setConfirmConversation(true); }}><Trash2 size={18} aria-hidden="true" /><Bi label={T.deleteConversation} reportable={false} /></button>
          </div>
        </Dialog>
      )}
      <div className="chat-head">
        {children}
        <button type="button" className="app-icon-button" aria-label="More" title="More" aria-haspopup="dialog" disabled={pending} onClick={() => setMenu(true)}><EllipsisVertical size={20} aria-hidden="true" /></button>
      </div>
      <ErrorBox message={error} />
      <div className="talk-list"><Thread turns={turns} englishAfter={englishAfter} onDeleteTurn={choosing ? setConfirmTurnId : undefined} /></div>
      <div className="talk-continue">
        <Link href={`/mei?c=${id}`} className="button primary"><Bi label={T.continueConversation} align="center" reportable={false} /></Link>
      </div>
    </>
  );
}
