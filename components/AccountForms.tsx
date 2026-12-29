"use client";

import Link from "next/link";
import { useId, useState, useTransition, type ReactNode } from "react";
import { FileText } from "lucide-react";
import { changePasswordAction, deleteAccountAction, sendEmailCheckAction } from "@/app/actions/account";
import { Bi, ErrorBox } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { DialogButtons } from "@/components/DialogButtons";
import { PasswordInput } from "@/components/PasswordInput";
import { clearOfflineCopies } from "@/lib/offline-copies";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { T, type Label } from "@/lib/ui-text";

type Result = { ok: true } | { ok: false; error: string };

// Runs one account action and keeps its error and waiting state.
function useAction() {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  function run(action: () => Promise<Result>, onDone: () => void) {
    setError("");
    start(async () => {
      const result = await orNetworkError(action());
      if (result.ok) onDone();
      else setError(result.error);
    });
  }
  return { error, pending, run };
}

function PasswordField({ label, value, onChange, isNew = false }: { label: Label; value: string; onChange: (value: string) => void; isNew?: boolean }) {
  const id = useId();
  return (
    <div className="form-field">
      <label htmlFor={id}><Bi label={label} reportable={false} /></label>
      <PasswordInput id={id} required minLength={isNew ? 8 : 1} maxLength={200} autoComplete={isNew ? "new-password" : "current-password"} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function Card({ title, children }: { title: Label; children: ReactNode }) {
  return <section className="card form-stack"><h2><Bi label={title} /></h2>{children}</section>;
}

// The "confirm your email" button. Used on the account page and in the banner.
export function SendEmailCheckButton() {
  const { error, pending, run } = useAction();
  const [sent, setSent] = useState(false);
  if (sent) return <p role="status">We sent a link. Please check your email, also the spam folder.</p>;
  return (
    <>
      <button type="button" className="button" disabled={pending} onClick={() => run(sendEmailCheckAction, () => setSent(true))}>
        <Bi label={pending ? { py: "Qǐng shāo děng…", en: "Please wait…" } : { py: "Quèrèn wǒ de yóuxiāng", en: "Confirm my email" }} reportable={false} />
      </button>
      {error && <p role="alert" className="form-error">{error}</p>}
    </>
  );
}

// Shows the email a person signed up with, and if it is confirmed. The email cannot be changed.
// (The old code for changing it is still in app/actions/account.ts, but no page uses it.)
export function EmailCard({ email, confirmed, canSend }: { email: string; confirmed: boolean; /** False while emails are not set up on the server. */ canSend: boolean }) {
  return (
    <Card title={T.email}>
      <div>
        <p className="[overflow-wrap:anywhere]"><strong>{email}</strong></p>
        <p className="form-help">This is the email you signed up with. It cannot be changed.</p>
      </div>
      <Bi label={confirmed ? { py: "Yǐ quèrèn", en: "Confirmed" } : { py: "Hái méi quèrèn", en: "Not confirmed yet" }} reportable={false} />
      {!confirmed && (canSend
        ? (
          <>
            <p className="form-help">We will send you a message. Tap the link in it to prove this address is yours.</p>
            <SendEmailCheckButton />
          </>
        )
        : <Bi label={{ py: "Yóujiàn hái méi kāifàng, qǐng shāohòu zài shì", en: "Emails are not switched on yet. Please try later." }} reportable={false} />)}
    </Card>
  );
}

// Changes the password. Other devices are signed out.
export function PasswordCard() {
  const { error, pending, run } = useAction();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  return (
    <Card title={{ py: "Mìmǎ", en: "Password" }}>
      <form className="form-stack" onSubmit={(event) => { event.preventDefault(); run(() => changePasswordAction({ current, next }), () => { setCurrent(""); setNext(""); showToast({ type: "success", py: "Mìmǎ gǎi hǎo le", en: "Your password is changed" }); }); }}>
        <PasswordField label={{ py: "Xiànzài de mìmǎ", en: "Current password" }} value={current} onChange={setCurrent} />
        <PasswordField label={{ py: "Xīn mìmǎ", en: "New password (8+ characters)" }} value={next} onChange={setNext} isNew />
        <ErrorBox message={error} />
        <button className="button" disabled={pending}><Bi label={{ py: "Gēnggǎi mìmǎ", en: "Change password" }} reportable={false} /></button>
      </form>
    </Card>
  );
}

// Download a copy of everything, or delete the account for good.
export function DataCard() {
  const { error, pending, run } = useAction();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  return (
    <>
      <Card title={{ py: "Wǒ de shùjù", en: "My data" }}>
        <p>You get one page with your profile, phrases, posts, messages and chats. You can read it, print it or save it as a PDF.</p>
        <Link href="/me/settings/account/my-data" prefetch={false} className="button"><FileText size={16} aria-hidden="true" /><Bi label={{ py: "Kàn wǒ de shùjù", en: "See and save my data" }} reportable={false} /></Link>
        <a href="/api/account/export" download="pinyin-talk-my-data.json" className="form-link form-help">For developers: the raw file</a>
      </Card>
      <Card title={{ py: "Shānchú zhànghào", en: "Delete account" }}>
        <p>This removes your account and everything in it for good.</p>
        <button type="button" className="button danger" onClick={() => setOpen(true)}><Bi label={{ py: "Shānchú wǒ de zhànghào", en: "Delete my account" }} reportable={false} /></button>
      </Card>
      {open && (
        <Dialog title={{ py: "Shānchú zhànghào", en: "Delete your account?" }} onClose={() => setOpen(false)} busy={pending}>
          <form onSubmit={(event) => { event.preventDefault(); void clearOfflineCopies(); run(() => deleteAccountAction(password), () => window.location.assign("/")); }}>
            <p>This deletes your profile, phrases, chats, recordings, pictures, posts, replies and messages. Groups you run are deleted too. Nobody can bring them back.</p>
            <PasswordField label={{ py: "Mìmǎ", en: "Type your password to confirm" }} value={password} onChange={setPassword} />
            <ErrorBox message={error} />
            <DialogButtons pending={pending} label={{ py: "Yǒngjiǔ shānchú", en: "Delete for good" }} onCancel={() => setOpen(false)} />
          </form>
        </Dialog>
      )}
    </>
  );
}
