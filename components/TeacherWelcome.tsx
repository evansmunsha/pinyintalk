"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { closeCardAction } from "@/app/actions/seen-cards";
import { Bi } from "@/components/Bi";

// A welcome for a new teacher: what they can do now. It shows on Home and on the Teaching profile page,
// until the person closes it. After that it never comes back.
export function TeacherWelcome({ canPublish }: { /** True when the teaching profile is not public yet. */ canPublish: boolean }) {
  const [open, setOpen] = useState(true);
  const [, start] = useTransition();
  if (!open) return null;
  return (
    <section className="card form-stack welcome-card" aria-labelledby="teacher-welcome-title">
      <h2 id="teacher-welcome-title"><Bi label={{ py: "Huānyíng nǐ, lǎoshī!", en: "Welcome, teacher!" }} reportable={false} /></h2>
      <ul className="form-tips">
        <li><Bi label={{ py: "Nǐ kěyǐ huídá xuéshēng de wèntí", en: "You can answer learners' questions" }} reportable={false} /></li>
        <li><Bi label={{ py: "Nǐ kěyǐ fēnxiǎng liànjiē", en: "You can share links" }} reportable={false} /></li>
        <li><Bi label={{ py: "Nǐ kěyǐ fàng nǐ de kèchéng liànjiē", en: "You can show a link to your lessons" }} reportable={false} /></li>
        <li><Bi label={{ py: "Xuéshēng kěyǐ zài “Zhǎo lǎoshī” lǐ zhǎodào nǐ", en: "Learners find you in Find a teacher" }} reportable={false} /></li>
      </ul>
      <div className="form-actions">
        {canPublish && <Link href="/me/settings/teaching" className="button primary"><Bi label={{ py: "Tiánxiě jiāoxué zīliào", en: "Fill in my teaching profile" }} reportable={false} /></Link>}
        <button type="button" className="button" onClick={() => { setOpen(false); start(() => closeCardAction("teacher-welcome")); }}><Bi label={{ py: "Zhīdào le", en: "Got it" }} reportable={false} /></button>
      </div>
    </section>
  );
}
