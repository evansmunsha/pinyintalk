"use client";

import { useState, type ReactNode } from "react";
import { Bi } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { T } from "@/lib/ui-text";

// The notice before a page outside Pinyin Talk opens in a new tab.
export function LeavingDialog({ url, onClose, children }: { url: string; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog title={{ py: "Líkāi Pinyin Talk", en: "Leaving Pinyin Talk" }} onClose={onClose}>
      {children}
      <p className="app-quote">{new URL(url).hostname}</p>
      <div className="app-dialog-actions">
        <button type="button" className="button" onClick={onClose}><Bi label={T.cancel} reportable={false} /></button>
        <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="button primary" onClick={onClose}><Bi label={T.continue} reportable={false} /></a>
      </div>
    </Dialog>
  );
}

// A link that a teacher or the admin wrote in a text. The address must already be checked with isSafeLink.
export function LeavingLink({ url, children }: { url: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="text-link" onClick={() => setOpen(true)}>{children}</button>
      {open && <LeavingDialog url={url} onClose={() => setOpen(false)}><Bi label={{ py: "Zhège yèmiàn bú shì wǒmen de", en: "This page is outside Pinyin Talk. We do not check it." }} reportable={false} /></LeavingDialog>}
    </>
  );
}
