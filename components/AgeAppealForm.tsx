"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { sendAgeAppealAction } from "@/app/actions/age-lock";
import { Bi, ErrorBox } from "@/components/Bi";
import { ToneField } from "@/components/FormParts";
import { Help } from "@/components/Help";
import { APPEAL_LETTERS } from "@/lib/age-lock-words";
import { clearOfflineCopies } from "@/lib/offline-copies";
import { orNetworkError } from "@/lib/safe-action";
import { T } from "@/lib/ui-text";

const WHERE = {
  "text:name": { py: "Nǐ zài míngzi lǐ xiě le shénme? Shì shénme yìsi?", en: "Your name: where did you write this, and what did you mean?" },
  "text:bio": { py: "Nǐ zài gèrén jièshào lǐ xiě le shénme? Shì shénme yìsi?", en: "About me: where did you write this, and what did you mean?" },
};

// "This is a mistake" on the locked page: a short form to the admin. Its rules are on the server (app/actions/age-lock.ts).
export function AgeAppealForm({ reason, state }: { reason: "said" | "text:name" | "text:bio"; /** "off": the table is not in the database yet. */ state: "ask" | "hidden" | "off" }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [about, setAbout] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  // Pages this phone kept for times without internet are not for a locked account.
  useEffect(() => { void clearOfflineCopies(); }, []);

  if (state === "hidden") return null;
  if (!open) return <button type="button" className="button" onClick={() => setOpen(true)}><Bi label={{ py: "Zhè shì cuòwù", en: "This is a mistake" }} reportable={false} /></button>;
  if (state === "off") return <p className="card" role="status"><Bi label={{ py: "Xiànzài hái bù néng yòng", en: "This form is not available now." }} reportable={false} /></p>;

  function send(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    start(async () => {
      const result = await orNetworkError(sendAgeAppealAction({ about: reason === "said" ? "" : about, text }));
      if (!result.ok) return setError(result.error);
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <form className="card form-stack" onSubmit={send}>
      <h2><Bi label={{ py: "Zhè shì cuòwù", en: "This is a mistake" }} reportable={false} /></h2>
      <Help label={{ py: "Guǎnlǐyuán huì dú. Zhǐ yòng wénzì bù néng zhèngmíng niánlíng, kěshì chéngshí de huídá hěn yǒu bāngzhù", en: "The admin reads this. Words alone cannot prove an age, but honest answers help." }} />
      {reason !== "said" && <ToneField label={WHERE[reason]} value={about} onChange={setAbout} min={3} max={APPEAL_LETTERS} rows={3} required counter />}
      <ToneField label={{ py: "Jièshào nǐ zìjǐ. Wèishénme nǐ quèdìng nǐ mǎn shíbā suì?", en: "Tell us about yourself and why you are sure you are 18 or older." }} value={text} onChange={setText} min={3} max={APPEAL_LETTERS} rows={4} required counter />
      <ErrorBox message={error} />
      <button className="button primary" disabled={pending}><Bi label={pending ? { py: "Zhèngzài fāsòng", en: "Sending…" } : T.send} reportable={false} /></button>
    </form>
  );
}
