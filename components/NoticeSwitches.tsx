"use client";

import { useState, useTransition } from "react";
import { setNoticeAction } from "@/app/actions/notifications";
import { ErrorBox } from "@/components/Bi";
import { SwitchRow } from "@/components/SwitchRow";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import type { Label } from "@/lib/ui-text";

// Switches for notifications. Used under Settings, Notifications, and on the page of a group.
export function NoticeSwitches({ rows }: { rows: { kind: string; label: Label; on: boolean; /** Shown, but it cannot be changed now. */ locked?: boolean }[] }) {
  const [off, setOff] = useState(() => rows.filter((row) => !row.on).map((row) => row.kind));
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const show = (kind: string, on: boolean) => setOff((kinds) => (on ? kinds.filter((item) => item !== kind) : [...kinds, kind]));

  function change(kind: string, on: boolean) {
    setError("");
    show(kind, on);
    start(async () => {
      const result = await orNetworkError(setNoticeAction(kind, on));
      if (result.ok) return showToast({ type: "success", py: "Bǎocún le", en: "Saved" });
      // It was not saved, so the switch goes back.
      show(kind, !on);
      setError(result.error);
    });
  }

  return (
    <>
      {rows.map((row) => <SwitchRow key={row.kind} label={row.label} on={!off.includes(row.kind)} disabled={pending || Boolean(row.locked)} onChange={(on) => change(row.kind, on)} />)}
      <ErrorBox message={error} />
    </>
  );
}
