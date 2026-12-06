"use client";

import { useId, useState, useTransition } from "react";
import { reportCommunityQuestionAction } from "@/app/actions/community-feedback";
import { Bi, ErrorBox } from "@/components/Bi";
import { ToneTextInput } from "@/components/ToneTextInput";
import { PROFILE } from "@/lib/ui-text";

export function CommunityQuestionReport({ questionId, compact = false }: { questionId: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  const noteInputId = useId();
  return (
    <div className={`space-y-2 ${compact ? "profile-report" : ""}`}>
      {!sent && (
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-label={compact ? `${PROFILE.reportPost.py} — ${PROFILE.reportPost.en}` : undefined}
          title={compact ? `${PROFILE.reportPost.py} — ${PROFILE.reportPost.en}` : undefined}
          className={`${compact ? "profile-report-trigger" : "min-h-9 rounded-lg px-2 text-xs text-stone-600 hover:bg-amber-50"}`}
        >
          {compact ? (
            <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 14V2m1 1h8l-2 2 2 2H4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : <Bi label={PROFILE.reportPost} reportable={false} />}
        </button>
      )}
      {open && !sent && (
        <form onSubmit={(event) => {
          event.preventDefault();
          setMessage("");
          start(async () => {
            const result = await reportCommunityQuestionAction({ questionId, note });
            if (result.ok) {
              setSent(true);
              setOpen(false);
            } else setMessage(result.error);
          });
        }} className="space-y-2 rounded-lg bg-amber-50 p-3">
          <div className="block">
            <label htmlFor={noteInputId}>
              <Bi label={PROFILE.reportNote} align="start" className="mb-1 text-sm" />
            </label>
            <ToneTextInput
              as="textarea"
              value={note}
              onChange={setNote}
              defaultOpen={false}
              inputProps={{ id: noteInputId, maxLength: 500, rows: 2, className: "w-full rounded-lg border border-stone-300 bg-white p-2" }}
            />
          </div>
          <ErrorBox message={message} />
          <button disabled={pending} className="min-h-10 rounded-lg bg-amber-800 px-4 text-white">
            <Bi label={pending ? PROFILE.sending : PROFILE.sendReport} reportable={false} />
          </button>
        </form>
      )}
      {sent && <p role="status" className="text-xs text-emerald-800"><Bi label={PROFILE.reportSent} align="start" /></p>}
    </div>
  );
}
