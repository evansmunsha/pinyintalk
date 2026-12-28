"use client";

import { Bi } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { T } from "@/lib/ui-text";

export type ConfirmDialogProps = {
  title: { py: string; en: string };
  message: { py: string; en: string };
  /** Label for the confirm button, for example "Delete". */
  confirmLabel: { py: string; en: string };
  /** Red border for actions that cannot be undone. */
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

// The app's own "are you sure?" popup. Never use the browser's confirm box.
export function ConfirmDialog({ title, message, confirmLabel, danger = false, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <Dialog title={title} onClose={onCancel}>
      <Bi label={message} reportable={false} />
      <div className="app-dialog-actions">
        <button type="button" onClick={onCancel} className="button">
          <Bi label={T.cancel} reportable={false} />
        </button>
        <button type="button" onClick={onConfirm} className={`button ${danger ? "danger" : "primary"}`}>
          <Bi label={confirmLabel} reportable={false} />
        </button>
      </div>
    </Dialog>
  );
}
