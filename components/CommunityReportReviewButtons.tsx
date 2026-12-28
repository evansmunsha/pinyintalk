"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { reviewCommunityReportAction } from "@/app/actions/community-feedback";
import { Bi } from "@/components/Bi";
import { orNetworkError } from "@/lib/safe-action";

export function CommunityReportReviewButtons({
  reportId,
}: {
  reportId: string;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function decide(status: "fixed" | "rejected") {
    setError("");
    start(async () => {
      const result = await orNetworkError(reviewCommunityReportAction(reportId, status));
      if (result.ok) router.refresh();
      else setError(result.error);
    });
  }

  return (
    <div>
      <div className="teacher-actions">
        <button
          type="button"
          disabled={pending}
          onClick={() => decide("fixed")}
          className="button primary"
        >
          <Bi label={{ py: "Xiūzhèng", en: "Mark fixed" }} />
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => decide("rejected")}
          className="button"
        >
          <Bi label={{ py: "Jùjué", en: "Reject" }} />
        </button>
      </div>
      {error && (
        <p role="alert" className="admin-error" style={{ marginTop: "0.5rem" }}>
          {error}
        </p>
      )}
    </div>
  );
}
