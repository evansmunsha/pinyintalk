"use client";

import { createPortal } from "react-dom";
import { Bi } from "@/components/Bi";

export type ConfirmDialogProps = {
  /** Label object shown as the dialog title (pinyin + English). */
  title: { py: string; en: string };
  /** Label object shown as the body message. */
  message: { py: string; en: string };
  /** Label for the confirm action button (e.g. "Delete"). */
  confirmLabel: { py: string; en: string };
  /** When true, the confirm button is styled red to indicate a destructive action. */
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Drop-in replacement for window.confirm. Renders a centred modal portal. */
export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return createPortal(
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 p-4"
      role="presentation"
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="w-full max-w-sm space-y-4 border border-[var(--line)] bg-[var(--card)] p-6 text-[var(--text)] shadow-xl"
        style={{ borderRadius: "10px" }}
      >
        <h2 id="confirm-dialog-title" className="m-0 text-lg font-semibold">
          <Bi label={title} reportable={false} />
        </h2>
        <p className="text-sm text-[var(--muted)]">
          <Bi label={message} align="start" reportable={false} />
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 border border-[var(--line)] bg-[var(--raised)] px-4 py-2 text-sm font-medium text-[var(--text)]"
            style={{ borderRadius: "8px" }}
          >
            <Bi label={{ py: "Qǔxiāo", en: "Cancel" }} reportable={false} />
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`flex-1 px-4 py-2 text-sm font-medium text-white ${danger ? "bg-red-600" : "bg-[var(--green)]"}`}
            style={{ borderRadius: "8px" }}
          >
            <Bi label={confirmLabel} reportable={false} />
          </button>
        </div>
      </section>
    </div>,
    document.body
  );
}
