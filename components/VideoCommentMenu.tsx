"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { EllipsisVertical } from "lucide-react";
import { deleteVideoCommentAction, reportVideoCommentAction } from "@/app/actions/teaching-videos";
import { Bi } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Dialog } from "@/components/Dialog";
import { ReportDialog } from "@/components/ReportDialog";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { errorLabel, T } from "@/lib/ui-text";

const DELETE = { py: "Shānchú pínglùn", en: "Delete comment" };

// The three dots on a comment. Everybody can report the words of another person. The writer, the teacher of the video and the admin can delete.
export function VideoCommentMenu({ commentId, mine, canDelete }: { commentId: string; mine: boolean; canDelete: boolean }) {
  const router = useRouter();
  const [view, setView] = useState<"closed" | "menu" | "report" | "delete">("closed");
  const [pending, start] = useTransition();
  const close = () => setView("closed");

  function remove() {
    close();
    start(async () => {
      const result = await orNetworkError(deleteVideoCommentAction(commentId));
      showToast(result.ok ? { type: "success", py: "Yǐ shānchú", en: "Deleted" } : { type: "error", ...errorLabel(result.error) });
      router.refresh();
    });
  }

  return (
    <>
      <button type="button" className="app-icon-button" aria-label="Comment menu" aria-haspopup="dialog" disabled={pending} onClick={() => setView("menu")}><EllipsisVertical size={18} aria-hidden="true" /></button>
      {view === "menu" && (
        <Dialog title={{ py: "Pínglùn", en: "Comment" }} onClose={close}>
          <div className="app-dialog-stack">
            {!mine && <button type="button" className="button" onClick={() => setView("report")}><Bi label={{ py: "Jǔbào pínglùn", en: "Report this comment" }} reportable={false} /></button>}
            {canDelete && <button type="button" className="button danger" onClick={() => setView("delete")}><Bi label={DELETE} reportable={false} /></button>}
          </div>
        </Dialog>
      )}
      {view === "report" && <ReportDialog question={{ py: "Zhège pínglùn yǒu shénme wèntí?", en: "What is wrong with this comment?" }} onSend={(note) => reportVideoCommentAction(commentId, note)} onClose={close} />}
      {view === "delete" && <ConfirmDialog title={DELETE} message={{ py: "Pínglùn hé tā de huífù dōu huì shānchú", en: "The comment and its replies will be removed for good." }} confirmLabel={T.delete} danger onCancel={close} onConfirm={remove} />}
    </>
  );
}
