"use client";

import { useId, useState, useTransition } from "react";
import { unstable_rethrow, useRouter } from "next/navigation";
import { EllipsisVertical } from "lucide-react";
import { reportCommunityQuestionAction } from "@/app/actions/community-feedback";
import { pinPostAction } from "@/app/actions/group-posts";
import { deletePublicProfileContentAction, updatePublicProfileContentAction } from "@/app/actions/community-profile";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Dialog } from "@/components/Dialog";
import { DialogButtons } from "@/components/DialogButtons";
import { MistakeReportDialog } from "@/components/ReportMistake";
import { ToneTextInput } from "@/components/ToneTextInput";
import { showToast } from "@/lib/toast";
import { BLOCKED_NOTICE, GROUP, PROFILE, T } from "@/lib/ui-text";

// The three dots menu on every post and reply.
// The author can edit or delete. Everyone else can report the post (goes to the admin)
// or report a mistake in the words (goes to the author). These two are never mixed up.
export function PostMenu({ contentType, contentId, questionId, text, meaning, owner, blocked = false, pinned = null }: {
  contentType: "question" | "response";
  contentId: string;
  questionId: string;
  text: string;
  meaning: string | null;
  owner: boolean;
  /** A block between the viewer and the author: corrections are not possible, a report to the admin still is. */
  blocked?: boolean;
  /** Only for the teacher of the group: is this post pinned to the top? Null: this person cannot pin it. */
  pinned?: boolean | null;
}) {
  const router = useRouter();
  const [view, setView] = useState<"closed" | "menu" | "report" | "mistake" | "edit" | "delete">("closed");
  const [editedText, setEditedText] = useState(text);
  const [editedMeaning, setEditedMeaning] = useState(meaning ?? "");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const fieldId = useId();

  function show(next: typeof view) {
    setError("");
    setView(next);
  }

  // Runs one server action, then closes the popup or shows what went wrong.
  function run(action: () => Promise<{ ok: true; warning?: string } | { ok: false; error: string }>, done: { py: string; en: string }) {
    setError("");
    start(async () => {
      try {
        const result = await action();
        if (!result.ok) return setError(result.error);
        setView("closed");
        showToast({ type: "success", py: done.py, en: result.warning ?? done.en });
        router.refresh();
      } catch (error) {
        // Moving to another page is not a network problem.
        unstable_rethrow(error);
        setError("Network problem. Please try again.");
      }
    });
  }

  return (
    <>
      <button type="button" className="app-icon-button" aria-label={PROFILE.postMenu.en} aria-haspopup="dialog" onClick={() => show("menu")}>
        <EllipsisVertical size={18} aria-hidden="true" />
      </button>

      {view === "menu" && (
        <Dialog title={PROFILE.postMenu} onClose={() => show("closed")}>
          <div className="app-dialog-stack">
            {pinned !== null && (
              <button type="button" className="button" disabled={pending} onClick={() => run(() => pinPostAction(questionId, !pinned), pinned ? GROUP.unpinDone : GROUP.pinDone)}>
                <Bi label={pinned ? GROUP.unpin : GROUP.pin} reportable={false} />
              </button>
            )}
            {owner ? (
              <>
                <button type="button" className="button" onClick={() => { setEditedText(text); setEditedMeaning(meaning ?? ""); show("edit"); }}>
                  <Bi label={PROFILE.editPost} reportable={false} />
                </button>
                <button type="button" className="button danger" onClick={() => show("delete")}>
                  <Bi label={PROFILE.deletePost} reportable={false} />
                </button>
              </>
            ) : (
              <>
                <button type="button" className={`button ${blocked ? "button--blocked" : ""}`} aria-disabled={blocked || undefined}
                  onClick={() => (blocked ? showToast({ type: "error", ...BLOCKED_NOTICE }) : show("mistake"))}>
                  <Bi label={{ py: "Bàogào cuòwù", en: "Report a mistake in the words" }} reportable={false} />
                </button>
                <button type="button" className="button" onClick={() => { setNote(""); show("report"); }}>
                  <Bi label={PROFILE.reportPost} reportable={false} />
                </button>
              </>
            )}
          </div>
          <ErrorBox message={error} />
        </Dialog>
      )}

      {view === "mistake" && (
        <MistakeReportDialog
          exactText={[text, meaning].filter(Boolean).join("\n")}
          target={{ type: "post_owner", targetId: contentId }}
          onClose={() => show("closed")}
        />
      )}

      {view === "report" && (
        <Dialog title={PROFILE.reportPost} onClose={() => show("closed")} busy={pending}>
          <form onSubmit={(event) => {
            event.preventDefault();
            run(() => reportCommunityQuestionAction({ ...(contentType === "response" ? { responseId: contentId } : { questionId }), note }), PROFILE.reportSent);
          }}>
            <div className="app-dialog-field">
              <label htmlFor={`${fieldId}-note`}><Bi label={PROFILE.reportNote} /></label>
              <ToneTextInput as="textarea" value={note} onChange={setNote} inputProps={{ id: `${fieldId}-note`, maxLength: 500, rows: 3 }} />
            </div>
            <ErrorBox message={error} />
            <DialogButtons pending={pending} label={PROFILE.sendReport} onCancel={() => show("closed")} />
          </form>
        </Dialog>
      )}

      {view === "edit" && (
        <Dialog title={PROFILE.editPost} onClose={() => show("closed")} busy={pending}>
          <form onSubmit={(event) => {
            event.preventDefault();
            run(() => updatePublicProfileContentAction({ contentType, contentId, text: editedText, meaning: editedMeaning }), { py: "Yǐ bǎocún", en: "Saved" });
          }}>
            <div className="app-dialog-field">
              <label htmlFor={`${fieldId}-text`}><Bi label={PROFILE.postText} /></label>
              <ToneTextInput as="textarea" value={editedText} onChange={setEditedText}
                inputProps={{ id: `${fieldId}-text`, required: true, minLength: 3, maxLength: contentType === "question" ? 500 : 1000, rows: 3 }} />
            </div>
            {(contentType === "question" || meaning !== null) && (
              <div className="app-dialog-field">
                <label htmlFor={`${fieldId}-meaning`}><Bi label={PROFILE.postMeaning} /></label>
                <ToneTextInput as="textarea" value={editedMeaning} onChange={setEditedMeaning}
                  inputProps={{ id: `${fieldId}-meaning`, required: contentType === "response", maxLength: contentType === "question" ? 300 : 1000, rows: 2 }} />
              </div>
            )}
            <ErrorBox message={error} />
            <DialogButtons pending={pending} label={PROFILE.save} onCancel={() => show("closed")} />
          </form>
        </Dialog>
      )}

      {view === "delete" && (
        <ConfirmDialog
          title={contentType === "question" ? PROFILE.deletePost : { py: "Shānchú huífù", en: "Delete reply" }}
          message={error ? { py: "Chū cuò le", en: error } : contentType === "question" ? PROFILE.confirmDeletePost : PROFILE.confirmDeleteReply}
          confirmLabel={pending ? PROFILE.deleting : T.delete}
          danger
          onCancel={() => show("closed")}
          onConfirm={() => { if (!pending) run(() => deletePublicProfileContentAction({ contentType, contentId }), { py: "Yǐ shānchú", en: "Deleted" }); }}
        />
      )}
    </>
  );
}
