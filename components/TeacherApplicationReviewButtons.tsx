"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { reviewTeacherApplicationAction } from "@/app/actions/community-roles";
import { Bi } from "@/components/Bi";

export function TeacherApplicationReviewButtons({
  applicationId,
}: {
  applicationId: string;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function decide(status: "approved" | "rejected") {
    setError("");
    start(async () => {
      const result = await reviewTeacherApplicationAction(
        applicationId,
        status
      );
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
          onClick={() => decide("approved")}
          className="button primary"
        >
          <Bi label={{ py: "Pīzhǔn", en: "Approve" }} />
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
