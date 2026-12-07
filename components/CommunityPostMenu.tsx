"use client";

import { useState, useTransition } from "react";
import {
  deletePublicProfileContentAction,
  updatePublicProfileContentAction,
} from "@/app/actions/community-profile";
import { reportCommunityQuestionAction } from "@/app/actions/community-feedback";
import { Bi } from "@/components/Bi";
import { ToneTextInput } from "@/components/ToneTextInput";
import { PROFILE } from "@/lib/ui-text";
import styles from "@/app/(app)/people/[id]/profile.module.css";

type Props = {
  contentType: "question" | "response";
  contentId: string;
  questionId: string;
  text: string;
  meaning: string | null;
  owner: boolean;
};

export function CommunityPostMenu({ contentType, contentId, questionId, text, meaning, owner }: Props) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"menu" | "report" | "edit" | "delete">("menu");
  const [editedText, setEditedText] = useState(text);
  const [editedMeaning, setEditedMeaning] = useState(meaning ?? "");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const [sent, setSent] = useState(false);

  function close() {
    setOpen(false);
    setView("menu");
    setMessage("");
  }

  function submitReport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    start(async () => {
      const result = await reportCommunityQuestionAction({
        ...(contentType === "response" ? { responseId: contentId } : { questionId }),
        note,
      });
      if (result.ok) setSent(true);
      else setMessage(result.error);
    });
  }

  function saveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    start(async () => {
      const result = await updatePublicProfileContentAction({
        contentType,
        contentId,
        text: editedText,
        meaning: editedMeaning,
      });
      if (result.ok) close();
      else setMessage(result.error);
    });
  }

  function deleteContent() {
    setMessage("");
    start(async () => {
      const result = await deletePublicProfileContentAction({ contentType, contentId });
      if (result.ok) {
        if (result.warning) setMessage(result.warning);
        else close();
      } else setMessage(result.error);
    });
  }

  return (
    <div className={styles.postMenu}>
      <button
        type="button"
        className={styles.postMenuTrigger}
        aria-label={`${PROFILE.postMenu.py} — ${PROFILE.postMenu.en}`}
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          setView("menu");
          setMessage("");
        }}
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor">
          <circle cx="8" cy="3" r="1.25" />
          <circle cx="8" cy="8" r="1.25" />
          <circle cx="8" cy="13" r="1.25" />
        </svg>
      </button>
      {open && (
        <div className={styles.postMenuPanel}>
          <div className={styles.postMenuHeading}><Bi label={PROFILE.postMenu} align="start" /></div>
          {view === "menu" && (
            <div className="space-y-1">
              {owner ? (
                <>
                  <button type="button" className={styles.postMenuAction} onClick={() => { setEditedText(text); setEditedMeaning(meaning ?? ""); setView("edit"); }}>
                    <Bi label={PROFILE.editPost} align="start" />
                  </button>
                  <button type="button" className={styles.postMenuAction} onClick={() => setView("delete")}>
                    <Bi label={PROFILE.deletePost} align="start" />
                  </button>
                </>
              ) : (
                <button type="button" className={styles.postMenuAction} onClick={() => { setNote(""); setSent(false); setView("report"); }}>
                  <Bi label={PROFILE.reportPost} align="start" />
                </button>
              )}
              <button type="button" className={styles.postMenuAction} onClick={close}>
                <Bi label={{ py: "qǔxiāo", en: "Cancel" }} align="start" />
              </button>
            </div>
          )}
          {view === "report" && (
            sent ? (
              <div role="status" className="space-y-2">
                <Bi label={PROFILE.reportSent} align="start" />
                <button type="button" className={styles.postMenuAction} onClick={close}>
                  <Bi label={{ py: "wánchéng", en: "Done" }} align="start" />
                </button>
              </div>
            ) : (
              <form onSubmit={submitReport} className="space-y-2">
                <label htmlFor={`post-report-${contentId}`}>
                  <Bi label={PROFILE.reportNote} align="start" className="mb-1 text-sm" />
                </label>
                <ToneTextInput
                  as="textarea"
                  value={note}
                  onChange={setNote}
                  defaultOpen={false}
                  inputProps={{ id: `post-report-${contentId}`, maxLength: 500, rows: 3, className: "w-full rounded-lg border border-stone-300 bg-white p-2" }}
                />
                {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
                <div className="flex gap-2">
                  <button type="button" className={styles.postMenuAction} onClick={() => setView("menu")}>
                    <Bi label={{ py: "qǔxiāo", en: "Cancel" }} align="start" />
                  </button>
                  <button type="submit" disabled={pending} className={styles.postMenuAction}>
                    <Bi label={pending ? PROFILE.sending : PROFILE.sendReport} align="start" reportable={false} />
                  </button>
                </div>
              </form>
            )
          )}
          {view === "edit" && (
            <form onSubmit={saveEdit} className="space-y-2">
              <label htmlFor={`post-edit-text-${contentId}`}><Bi label={PROFILE.postText} align="start" className="mb-1 text-sm" /></label>
              <ToneTextInput
                as="textarea"
                value={editedText}
                onChange={setEditedText}
                defaultOpen={false}
                inputProps={{ id: `post-edit-text-${contentId}`, required: true, minLength: 3, maxLength: 1000, rows: 3, className: "w-full rounded-lg border border-stone-300 bg-white p-2" }}
              />
              {(contentType === "question" || meaning !== null) && (
                <>
                  <label htmlFor={`post-edit-meaning-${contentId}`}><Bi label={PROFILE.postMeaning} align="start" className="mb-1 text-sm" /></label>
                  <textarea
                    id={`post-edit-meaning-${contentId}`}
                    value={editedMeaning}
                    onChange={(event) => setEditedMeaning(event.target.value)}
                    required={contentType === "response"}
                    maxLength={contentType === "response" ? 1000 : 300}
                    rows={2}
                    className="w-full rounded-lg border border-stone-300 bg-white p-2"
                  />
                </>
              )}
              {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
              <div className="flex gap-2">
                <button type="button" className={styles.postMenuAction} onClick={() => setView("menu")}>
                  <Bi label={{ py: "qǔxiāo", en: "Cancel" }} align="start" />
                </button>
                <button type="submit" disabled={pending} className={styles.postMenuAction}>
                  <Bi label={pending ? PROFILE.saving : PROFILE.save} align="start" reportable={false} />
                </button>
              </div>
            </form>
          )}
          {view === "delete" && (
            <div className="space-y-2">
              <Bi label={contentType === "question" ? PROFILE.confirmDeletePost : PROFILE.confirmDeleteReply} align="start" />
              {message && <p role="alert" className="text-sm text-amber-800">{message}</p>}
              <div className="flex gap-2">
                <button type="button" disabled={pending} className={styles.postMenuAction} onClick={() => setView("menu")}>
                  <Bi label={{ py: "qǔxiāo", en: "Cancel" }} align="start" />
                </button>
                <button type="button" disabled={pending} className={styles.postMenuAction} onClick={deleteContent}>
                  <Bi label={pending ? PROFILE.deleting : PROFILE.deletePost} align="start" reportable={false} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
