"use client";

import { useState, useTransition } from "react";
import { updateMistakeReportStatus } from "@/app/actions/mistake-reports";
import { Bi } from "@/components/Bi";

export function ReportStatusButtons({ reportId }: { reportId: string }) {
  const [error, setError] = useState<{ py: string; en: string } | null>(null);
  const [pending, start] = useTransition();

  function update(status: "fixed" | "rejected") {
    setError(null);
    start(async () => {
      const result = await updateMistakeReportStatus(reportId, status)
        .catch(() => ({ ok: false as const, error: { py: "Wǎngluò yǒu wèntí", en: "Network problem. Please try again." } }));
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div>
      <div className="teacher-actions">
        <button
          type="button"
          disabled={pending}
          onClick={() => update("fixed")}
          className="button primary"
        >
          <Bi label={{ py: "Yǐ xiūfù", en: "Mark fixed" }} reportable={false} />
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => update("rejected")}
          className="button"
        >
          <Bi label={{ py: "Bù cǎinà", en: "Reject" }} reportable={false} />
        </button>
      </div>
      {error && (
        <p role="alert" className="admin-error" style={{ marginTop: "0.5rem" }}>
          <Bi label={error} align="start" />
        </p>
      )}
    </div>
  );
}
