"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { Bi } from "@/components/Bi";
import { LeavingDialog } from "@/components/LeavingLink";

// Opens a teacher's own lesson page in a new tab, after saying that it is outside Pinyin Talk.
export function BookLessonsButton({ url }: { url: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="button primary" onClick={() => setOpen(true)}>
        <ExternalLink size={16} aria-hidden="true" />
        <Bi label={{ py: "Yùdìng wǒ de kèchéng", en: "Book lessons with me" }} reportable={false} />
      </button>
      {open && <LeavingDialog url={url} onClose={() => setOpen(false)}><Bi label={{ py: "Zhè shì lǎoshī zìjǐ de yèmiàn, kèchéng hé fùkuǎn yóu nǐ hé lǎoshī juédìng", en: "This is the teacher's own page. Lessons and payment are between you and the teacher." }} reportable={false} /></LeavingDialog>}
    </>
  );
}
