"use client";

import { useState, useTransition } from "react";
import { ErrorBox } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { DialogButtons } from "@/components/DialogButtons";
import { ToneField } from "@/components/FormParts";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { T, type Label } from "@/lib/ui-text";

// The popup for a report about a video or a comment. The report goes to the admin.
export function ReportDialog({ question, onSend, onClose }: { question: Label; onSend: (note: string) => Promise<{ ok: true } | { ok: false; error: string }>; onClose: () => void }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function send(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    start(async () => {
      const result = await orNetworkError(onSend(note));
      if (!result.ok) return setError(result.error);
      onClose();
      showToast({ type: "success", py: "Xièxie, guǎnlǐyuán huì kàn", en: "Thank you. The admin will look at it." });
    });
  }

  return (
    <Dialog title={{ py: "Jǔbào", en: "Report" }} onClose={onClose} busy={pending}>
      <form onSubmit={send}>
        <ToneField label={question} value={note} onChange={setNote} min={3} max={500} rows={3} required />
        <ErrorBox message={error} />
        <DialogButtons pending={pending} label={T.send} onCancel={onClose} />
      </form>
    </Dialog>
  );
}
