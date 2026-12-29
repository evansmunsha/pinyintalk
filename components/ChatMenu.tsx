"use client";

import { useState, type ReactNode } from "react";
import { EllipsisVertical } from "lucide-react";
import { Dialog } from "@/components/Dialog";

// The three dots on top of a private chat: follow, block and report. So the messages get the room.
export function ChatMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="app-icon-button" aria-label="Follow, block or report" title="Follow, block or report" aria-haspopup="dialog" onClick={() => setOpen(true)}><EllipsisVertical size={20} aria-hidden="true" /></button>
      {open && <Dialog title={{ py: "Zhège rén", en: "This person" }} onClose={() => setOpen(false)}><div className="app-dialog-stack">{children}</div></Dialog>}
    </>
  );
}
