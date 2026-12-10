"use client";

import { useId, useState, useTransition } from "react";
import { applyForTeacherAction } from "@/app/actions/community-roles";
import { Bi, ErrorBox } from "@/components/Bi";
import { ToneTextInput } from "@/components/ToneTextInput";

const STATUS_LABELS: Record<string, { py: string; en: string }> = {
  pending: { py: "Dài shěnchá", en: "Application pending" },
  approved: { py: "Yǐ pīzhǔn", en: "You are approved as a teacher" },
  rejected: { py: "Wèi pīzhǔn", en: "Application not approved" },
};

export function TeacherApplicationForm({
  initialStatus,
}: {
  initialStatus?: string;
}) {
  const [note, setNote] = useState("");
  const [status, setStatus] = useState(initialStatus ?? "");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const noteInputId = useId();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    start(async () => {
      const result = await applyForTeacherAction(note);
      if (result.ok) setStatus("pending");
      else setError(result.error);
    });
  }

  /* Application already submitted or approved */
  if (status) {
    const label = STATUS_LABELS[status] ?? STATUS_LABELS.pending;
    return (
      <div className="card">
        <Bi label={label} align="start" />
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card pt-community-form" style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
      <div>
        <label htmlFor={noteInputId} className="pt-community-question-label" style={{ marginTop: 0 }}>
          <Bi
            label={{ py: "Nǐ de shēnqǐng", en: "Your application" }}
            align="start"
          />
        </label>
        <div style={{ marginTop: "0.5rem" }}>
          <ToneTextInput
            as="textarea"
            value={note}
            onChange={setNote}
            defaultOpen={false}
            inputProps={{
              id: noteInputId,
              required: true,
              minLength: 20,
              maxLength: 1000,
              rows: 5,
              placeholder:
                "Describe your Mandarin experience and how you would help learners…",
              className: "pt-community textarea",
              style: { width: "100%" },
            }}
          />
        </div>
      </div>
      <ErrorBox message={error} />
      <div className="pt-community-form-actions">
        <button
          type="submit"
          disabled={pending}
          className="button primary pt-community-submit"
        >
          <Bi
            label={{
              py: pending ? "Zhèngzài fāsòng…" : "Tíjiāo shēnqǐng",
              en: pending ? "Sending…" : "Submit application",
            }}
          />
        </button>
      </div>
    </form>
  );
}
