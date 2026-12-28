"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { dismissUserReportAction } from "@/app/actions/community-roles";
import { Bi } from "@/components/Bi";
import { SuspendButton } from "@/components/AdminForms";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { orNetworkError } from "@/lib/safe-action";

/**
 * Buttons shown on each admin user-report card:
 * Dismiss (marks the report closed), Suspend the reported person
 * (they cannot sign in), and Open their profile (a link).
 * Confirmations use the shared in-app popup, not the browser's.
 */
export function UserReportAdminActions({
  reportId,
  reportedUserId,
  reportedUserName,
}: {
  reportId: string;
  reportedUserId: string;
  reportedUserName: string;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [confirmDismiss, setConfirmDismiss] = useState(false);

  function dismiss() {
    setConfirmDismiss(false);
    setError("");
    setMessage("");
    start(async () => {
      const res = await orNetworkError(dismissUserReportAction(reportId));
      if (res.ok) setMessage("Bàogào yǐ guānbì · Report closed.");
      else setError(res.error);
    });
  }

  return (
    <div className="teacher-actions">
      {confirmDismiss && (
        <ConfirmDialog
          title={{ py: "Guānbì bàogào", en: "Close report" }}
          message={{ py: "Bù chǔlǐ zhège bàogào ma?", en: "Close this report without taking action?" }}
          confirmLabel={{ py: "Guānbì", en: "Close" }}
          onCancel={() => setConfirmDismiss(false)}
          onConfirm={dismiss}
        />
      )}
      <button type="button" className="button" disabled={pending} onClick={() => setConfirmDismiss(true)}>
        <Bi label={{ py: "Hūlüè", en: "Dismiss" }} />
      </button>
      <SuspendButton userId={reportedUserId} name={reportedUserName} suspended={false} />
      <Link href={`/people/${encodeURIComponent(reportedUserId)}`} className="button">
        <Bi label={{ py: "Kàn zīliào", en: "Open profile" }} />
      </Link>
      {error && <p role="alert" className="admin-error">{error}</p>}
      {message && <p role="status" className="teacher-notice">{message}</p>}
    </div>
  );
}
