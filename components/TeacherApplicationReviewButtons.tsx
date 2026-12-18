"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { reviewTeacherApplicationAction } from "@/app/actions/community-roles";
import { Bi } from "@/components/Bi";

type View = "idle" | "approving" | "rejecting";

export function TeacherApplicationReviewButtons({
  applicationId,
}: {
  applicationId: string;
}) {
  const router = useRouter();
  const [view, setView] = useState<View>("idle");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function decide(status: "approved" | "rejected", message?: string) {
    setError("");
    start(async () => {
      const result = await reviewTeacherApplicationAction(
        applicationId,
        status,
        message,
      );
      if (result.ok) router.refresh();
      else setError(result.error);
    });
  }

  return (
    <div className="teacher-review">

      {/* ── Main buttons ─────────────────────────────────── */}
      {view === "idle" && (
        <div className="teacher-actions">
          <button
            type="button"
            disabled={pending}
            onClick={() => setView("approving")}
            className="button primary"
          >
            <Bi label={{ py: "Pīzhǔn", en: "Approve" }} />
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => setView("rejecting")}
            className="button"
          >
            <Bi label={{ py: "Jùjué", en: "Decline" }} />
          </button>
        </div>
      )}

      {/* ── Approve confirmation ──────────────────────────── */}
      {view === "approving" && (
        <div className="teacher-confirm">
          <p className="teacher-confirm-text">
            <Bi
              label={{
                py: "Quèrèn pīzhǔn zhège shēnqǐng?",
                en: "Approve this application? The person will get the teacher role and a notification.",
              }}
              align="start"
            />
          </p>
          <div className="teacher-actions">
            <button
              type="button"
              disabled={pending}
              onClick={() => decide("approved")}
              className="button primary"
            >
              <Bi label={pending
                ? { py: "Zhèngzài pīzhǔn…", en: "Approving…" }
                : { py: "Shì, pīzhǔn", en: "Yes, approve" }
              } />
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setView("idle")}
              className="button"
            >
              <Bi label={{ py: "Qǔxiāo", en: "Cancel" }} />
            </button>
          </div>
        </div>
      )}

      {/* ── Decline with reason ───────────────────────────── */}
      {view === "rejecting" && (
        <div className="teacher-confirm">
          <label htmlFor={`reject-reason-${applicationId}`}>
            <Bi
              label={{
                py: "Jùjué yuányīn (kě xuǎn)",
                en: "Reason for declining (optional — sent to the applicant)",
              }}
              align="start"
            />
          </label>
          <textarea
            id={`reject-reason-${applicationId}`}
            className="admin-report-note"
            style={{ display: "block", width: "100%", marginTop: "0.5rem", font: "inherit", resize: "vertical" }}
            rows={3}
            maxLength={1000}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. We need more information about your teaching experience."
          />
          <div className="teacher-actions" style={{ marginTop: "0.5rem" }}>
            <button
              type="button"
              disabled={pending}
              onClick={() => decide("rejected", reason.trim() || undefined)}
              className="button"
            >
              <Bi label={pending
                ? { py: "Zhèngzài jùjué…", en: "Declining…" }
                : { py: "Jùjué shēnqǐng", en: "Decline application" }
              } />
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => { setView("idle"); setReason(""); }}
              className="button"
            >
              <Bi label={{ py: "Qǔxiāo", en: "Cancel" }} />
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="admin-error" style={{ marginTop: "0.5rem" }}>
          {error}
        </p>
      )}
    </div>
  );
}
