"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck } from "lucide-react";
import { Bi, ErrorBox } from "@/components/Bi";
import { markRead } from "@/lib/mark-read";

// The button "Mark all as read", in the bell panel and on the Notifications page.
export function MarkNotificationsRead({ onDone }: { onDone?: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function markAll() {
    setBusy(true);
    setError("");
    const done = await markRead({ all: true });
    setBusy(false);
    if (!done) return setError("Network problem. Please try again.");
    onDone?.();
    router.refresh();
  }

  return (
    <>
      <button type="button" className="button" disabled={busy} onClick={markAll}>
        <CheckCheck size={16} aria-hidden="true" />
        <Bi label={{ py: "Quánbù biāo wéi yǐ dú", en: "Mark all as read" }} reportable={false} />
      </button>
      <ErrorBox message={error} />
    </>
  );
}
