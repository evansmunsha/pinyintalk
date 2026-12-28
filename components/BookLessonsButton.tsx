"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { Bi } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { T } from "@/lib/ui-text";

// Opens a teacher's own lesson page in a new tab, after saying that it is outside Pinyin Talk.
export function BookLessonsButton({ url }: { url: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="button primary" onClick={() => setOpen(true)}>
        <ExternalLink size={16} aria-hidden="true" />
        <Bi label={{ py: "Yùdìng wǒ de kèchéng", en: "Book lessons with me" }} reportable={false} />
      </button>
      {open && (
        <Dialog title={{ py: "Líkāi Pinyin Talk", en: "Leaving Pinyin Talk" }} onClose={() => setOpen(false)}>
          <p>This opens the teacher&apos;s own page. Lessons and payment there are between you and the teacher.</p>
          <p className="app-quote">{new URL(url).hostname}</p>
          <div className="app-dialog-actions">
            <button type="button" className="button" onClick={() => setOpen(false)}><Bi label={T.cancel} reportable={false} /></button>
            <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="button primary" onClick={() => setOpen(false)}><Bi label={T.continue} reportable={false} /></a>
          </div>
        </Dialog>
      )}
    </>
  );
}
