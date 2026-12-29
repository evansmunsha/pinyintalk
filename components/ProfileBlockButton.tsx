"use client";

import { useState, useTransition } from "react";
import { unstable_rethrow, useRouter } from "next/navigation";
import { Ban, Flag } from "lucide-react";
import { blockUserAction, reportPrivateThreadAction, unblockUserAction } from "@/app/actions/social";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Dialog } from "@/components/Dialog";
import { DialogButtons } from "@/components/DialogButtons";
import { ToneTextInput } from "@/components/ToneTextInput";
import { showToast } from "@/lib/toast";

type Result = { ok: true } | { ok: false; error: string };

// Block, unblock and report a person. Used on profiles and in private chats.
// The confirm and report forms open in popups.
export function ProfileBlockButton({ userId, initialBlocked, showReport = true }: { userId: string; initialBlocked: boolean; /** The list under People and privacy shows only Unblock. */ showReport?: boolean }) {
  const router = useRouter();
  const [popup, setPopup] = useState<"none" | "block" | "report">("none");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const blockLabel = initialBlocked ? { py: "Jiěchú lāhēi", en: "Unblock" } : { py: "Lāhēi", en: "Block" };

  function run(action: () => Promise<Result>, done: { py: string; en: string }) {
    if (pending) return;
    setError("");
    start(async () => {
      try {
        const result = await action();
        if (!result.ok) return setError(result.error);
        setPopup("none");
        setNote("");
        showToast({ type: "success", ...done });
        router.refresh();
      } catch (error) {
        // Moving to another page is not a network problem.
        unstable_rethrow(error);
        setError("Network problem. Please try again.");
      }
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className="button" onClick={() => { setError(""); setPopup("block"); }}>
        <Ban size={16} aria-hidden="true" /><Bi label={blockLabel} reportable={false} />
      </button>
      {showReport && (
        <button type="button" className="button" onClick={() => { setError(""); setPopup("report"); }}>
          <Flag size={16} aria-hidden="true" /><Bi label={{ py: "Jǔbào", en: "Report" }} reportable={false} />
        </button>
      )}
      {popup === "block" && (
        <ConfirmDialog
          title={blockLabel}
          message={error ? { py: "Chū cuò le", en: error } : initialBlocked
            ? { py: "Yào jiěchú lāhēi ma?", en: "You two can write, reply, follow and give feedback again. To follow each other, you need to tap Follow again." }
            : { py: "Yào lāhēi zhège rén ma?", en: "You two stop following each other. You cannot message, reply, like, follow, give voice feedback or send corrections to each other. You both still see each other's posts." }}
          confirmLabel={blockLabel}
          danger={!initialBlocked}
          onCancel={() => setPopup("none")}
          onConfirm={() => initialBlocked
            ? run(() => unblockUserAction(userId), { py: "Yǐ jiěchú lāhēi", en: "Unblocked" })
            : run(() => blockUserAction(userId), { py: "Yǐ lāhēi", en: "Blocked" })}
        />
      )}
      {popup === "report" && (
        <Dialog title={{ py: "Jǔbào zhège rén", en: "Report this person" }} onClose={() => setPopup("none")} busy={pending}>
          <form onSubmit={(event) => { event.preventDefault(); run(() => reportPrivateThreadAction({ targetUserId: userId, note }), { py: "Bàogào yǐ fāsòng", en: "Report sent" }); }}>
            <div className="app-dialog-field">
              <label htmlFor={`report-${userId}`}><Bi label={{ py: "Yǒu shénme wèntí?", en: "What is the problem?" }} reportable={false} /></label>
              <ToneTextInput as="textarea" value={note} onChange={setNote} inputProps={{ id: `report-${userId}`, required: true, minLength: 3, maxLength: 500, rows: 3 }} />
            </div>
            <ErrorBox message={error} />
            <DialogButtons pending={pending} label={{ py: "Fāsòng bàogào", en: "Send report" }} onCancel={() => setPopup("none")} />
          </form>
        </Dialog>
      )}
    </div>
  );
}
