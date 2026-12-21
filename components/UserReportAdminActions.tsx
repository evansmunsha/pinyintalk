"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { dismissUserReportAction } from "@/app/actions/community-roles";
import { blockUserAction } from "@/app/actions/social";
import { Bi } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";

/**
 * Buttons shown on each admin user-report card:
 * Dismiss (marks the report closed), Block the reported user
 * (uses the existing block action), and Open their profile (a link).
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
  const [confirmBlock, setConfirmBlock] = useState(false);

  function dismiss() {
    setConfirmDismiss(false);
    setError("");
    setMessage("");
    start(async () => {
      const res = await dismissUserReportAction(reportId);
      if (res.ok) setMessage("Bào gào yǐ guānbì · Report closed.");
      else setError(res.error);
    });
  }

  function block() {
    setConfirmBlock(false);
    setError("");
    setMessage("");
    start(async () => {
      const res = await blockUserAction(reportedUserId);
      if (res.ok) setMessage("Yǐ fēngsuǒ · This user is now blocked for you.");
      else setError(res.error);
    });
  }

  return (
    <div className="teacher-actions">
      {confirmDismiss && (
        <ConfirmDialog
          title={{ py: "Guānbì bào gào", en: "Close report" }}
          message={{ py: "Bù chǔlǐ zhège bào gào ma?", en: "Close this report without taking action?" }}
          confirmLabel={{ py: "Guānbì", en: "Close" }}
          onCancel={() => setConfirmDismiss(false)}
          onConfirm={dismiss}
        />
      )}
      {confirmBlock && (
        <ConfirmDialog
          title={{ py: "Fēngsuǒ yònghù", en: "Block user" }}
          message={{ py: `Fēngsuǒ ${reportedUserName} ma? Tā bùnéng zài liáotiān.`, en: `Block ${reportedUserName}? They will not be able to message or follow you.` }}
          confirmLabel={{ py: "Fēngsuǒ", en: "Block" }}
          danger
          onCancel={() => setConfirmBlock(false)}
          onConfirm={block}
        />
      )}
      <button type="button" className="button" disabled={pending} onClick={() => setConfirmDismiss(true)}>
        <Bi label={{ py: "Bù lǐ huì", en: "Dismiss" }} />
      </button>
      <button type="button" className="button" disabled={pending} onClick={() => setConfirmBlock(true)}>
        <Bi label={{ py: "Fēngsuǒ yònghù", en: "Block user" }} />
      </button>
      <Link href={`/people/${encodeURIComponent(reportedUserId)}`} className="button">
        <Bi label={{ py: "Kàn zīliào", en: "Open profile" }} />
      </Link>
      {error && <p role="alert" className="admin-error">{error}</p>}
      {message && <p role="status" className="teacher-notice">{message}</p>}
    </div>
  );
}
