"use client";

import { useState, useTransition } from "react";
import { Ellipsis, X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  deletePublicProfileContentAction,
  updatePublicProfileContentAction,
} from "@/app/actions/community-profile";
import { reportCommunityQuestionAction } from "@/app/actions/community-feedback";
import { Bi } from "@/components/Bi";
import { ToneTextInput } from "@/components/ToneTextInput";
import { PROFILE } from "@/lib/ui-text";

type Props = {
  contentType: "question" | "response";
  contentId: string;
  questionId: string;
  text: string;
  meaning: string | null;
  owner: boolean;
};

export function PublicProfilePostMenu({
  contentType,
  contentId,
  questionId,
  text,
  meaning,
  owner,
}: Props) {
  const router = useRouter();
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
      if (result.ok) {
        close();
        router.refresh();
      }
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
        router.refresh();
      } else setMessage(result.error);
    });
  }

  return (
    <div className="profile-rebuild__post-menu">
      <button
        type="button"
        className="profile-rebuild__icon-button"
        aria-label={`${PROFILE.postMenu.py} — ${PROFILE.postMenu.en}`}
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          setView("menu");
          setMessage("");
        }}
      >
        {open ? <X size={18} aria-hidden="true" /> : <Ellipsis size={19} aria-hidden="true" />}
      </button>
      {open && (
        <div className="profile-rebuild__menu-panel">
          <div className="profile-rebuild__menu-title">
            <Bi label={PROFILE.postMenu} align="start" />
          </div>
          {view === "menu" && (
            <div className="profile-rebuild__menu-options">
              {owner ? (
                <>
                  <button
                    type="button"
                    className="profile-rebuild__menu-action"
                    onClick={() => {
                      setEditedText(text);
                      setEditedMeaning(meaning ?? "");
                      setView("edit");
                    }}
                  >
                    <Bi label={PROFILE.editPost} align="start" />
                  </button>
                  <button
                    type="button"
                    className="profile-rebuild__menu-action"
                    onClick={() => setView("delete")}
                  >
                    <Bi label={PROFILE.deletePost} align="start" />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="profile-rebuild__menu-action"
                  onClick={() => {
                    setNote("");
                    setSent(false);
                    setView("report");
                  }}
                >
                  <Bi label={PROFILE.reportPost} align="start" />
                </button>
              )}
              <button type="button" className="profile-rebuild__menu-action" onClick={close}>
                <Bi label={{ py: "Qǔxiāo", en: "Cancel" }} align="start" />
              </button>
            </div>
          )}
          {view === "report" && (
            sent ? (
              <div className="profile-rebuild__menu-stack" role="status">
                <Bi label={PROFILE.reportSent} align="start" />
                <button type="button" className="profile-rebuild__menu-action" onClick={close}>
                  <Bi label={{ py: "Wánchéng", en: "Done" }} align="start" />
                </button>
              </div>
            ) : (
              <form onSubmit={submitReport} className="profile-rebuild__menu-stack">
                <label htmlFor={`profile-report-${contentId}`}>
                  <Bi label={PROFILE.reportNote} align="start" />
                </label>
                <ToneTextInput
                  as="textarea"
                  value={note}
                  onChange={setNote}
                  inputProps={{
                    id: `profile-report-${contentId}`,
                    maxLength: 500,
                    rows: 3,
                    className: "profile-rebuild__menu-field",
                  }}
                />
                {message && <p role="alert" className="profile-rebuild__menu-error">{message}</p>}
                <div className="profile-rebuild__menu-row">
                  <button type="button" className="profile-rebuild__menu-action" onClick={() => setView("menu")}>
                    <Bi label={{ py: "Qǔxiāo", en: "Cancel" }} align="start" />
                  </button>
                  <button type="submit" disabled={pending} className="profile-rebuild__menu-action">
                    <Bi label={pending ? PROFILE.sending : PROFILE.sendReport} align="start" />
                  </button>
                </div>
              </form>
            )
          )}
          {view === "edit" && (
            <form onSubmit={saveEdit} className="profile-rebuild__menu-stack">
              <label htmlFor={`profile-edit-text-${contentId}`}>
                <Bi label={PROFILE.postText} align="start" />
              </label>
              <ToneTextInput
                as="textarea"
                value={editedText}
                onChange={setEditedText}
                inputProps={{
                  id: `profile-edit-text-${contentId}`,
                  required: true,
                  minLength: 3,
                  maxLength: 1000,
                  rows: 3,
                  className: "profile-rebuild__menu-field",
                }}
              />
              {(contentType === "question" || meaning !== null) && (
                <>
                  <label htmlFor={`profile-edit-meaning-${contentId}`}>
                    <Bi label={PROFILE.postMeaning} align="start" />
                  </label>
                  <ToneTextInput
                    as="textarea"
                    value={editedMeaning}
                    onChange={setEditedMeaning}
                    inputProps={{
                      id: `profile-edit-meaning-${contentId}`,
                      required: contentType === "response",
                      maxLength: contentType === "response" ? 1000 : 300,
                      rows: 2,
                      className: "profile-rebuild__menu-field",
                    }}
                  />
                </>
              )}
              {message && <p role="alert" className="profile-rebuild__menu-error">{message}</p>}
              <div className="profile-rebuild__menu-row">
                <button type="button" className="profile-rebuild__menu-action" onClick={() => setView("menu")}>
                  <Bi label={{ py: "Qǔxiāo", en: "Cancel" }} align="start" />
                </button>
                <button type="submit" disabled={pending} className="profile-rebuild__menu-action">
                  <Bi label={pending ? PROFILE.saving : PROFILE.save} align="start" />
                </button>
              </div>
            </form>
          )}
          {view === "delete" && (
            <div className="profile-rebuild__menu-stack">
              <Bi
                label={contentType === "question" ? PROFILE.confirmDeletePost : PROFILE.confirmDeleteReply}
                align="start"
              />
              {message && <p role="alert" className="profile-rebuild__menu-error">{message}</p>}
              <div className="profile-rebuild__menu-row">
                <button type="button" disabled={pending} className="profile-rebuild__menu-action" onClick={() => setView("menu")}>
                  <Bi label={{ py: "Qǔxiāo", en: "Cancel" }} align="start" />
                </button>
                <button type="button" disabled={pending} className="profile-rebuild__menu-action" onClick={deleteContent}>
                  <Bi label={pending ? PROFILE.deleting : PROFILE.deletePost} align="start" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
