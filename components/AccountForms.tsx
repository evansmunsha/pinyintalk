"use client";

import { useId, useState, useTransition, type ReactNode } from "react";
import { Download } from "lucide-react";
import { changeEmailAction, changePasswordAction, deleteAccountAction, sendEmailCheckAction } from "@/app/actions/account";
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
        <Bi label={pending ? { py: "Qǐng shāo děng…", en: "Please wait…" } : { py: "Fāsòng liànjiē", en: "Send me the link" }} reportable={false} />
      </button>
      {error && <p role="alert" className="form-error">{error}</p>}
    </>
  );
}

// Shows the current email, whether it is confirmed, and a form to change it.
export function EmailCard({ email, status }: { email: string; status: "checked" | "unchecked" | "off" }) {
  const { error, pending, run } = useAction();
  const [next, setNext] = useState("");
  const [password, setPassword] = useState("");
  const [sentTo, setSentTo] = useState("");
  const id = useId();
  return (
    <Card title={T.email}>
      <p>{email} {status === "checked" && <strong>· Confirmed</strong>}</p>
      {status === "unchecked" && <SendEmailCheckButton />}
      {sentTo ? <p role="status">Open the link we sent to {sentTo}. Your old email stays until then.</p> : (
        <form className="form-stack" onSubmit={(event) => { event.preventDefault(); run(() => changeEmailAction({ email: next, password }), () => { setSentTo(next); setPassword(""); }); }}>
          <div className="form-field">
            <label htmlFor={id}><Bi label={{ py: "Xīn yóuxiāng", en: "New email" }} reportable={false} /></label>
            <input id={id} type="email" required maxLength={254} autoComplete="email" value={next} onChange={(event) => setNext(event.target.value)} />
          </div>
          <PasswordField label={{ py: "Xiànzài de mìmǎ", en: "Current password" }} value={password} onChange={setPassword} />
          <ErrorBox message={error} />
          <button className="button" disabled={pending}><Bi label={{ py: "Gēnggǎi yóuxiāng", en: "Change email" }} reportable={false} /></button>
        </form>
      )}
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
        <p>Get a file with your profile, phrases, chats, posts and messages.</p>
        <a href="/api/account/export" download="pinyin-talk-my-data.json" className="button"><Download size={16} aria-hidden="true" /><Bi label={{ py: "Xiàzài wǒ de shùjù", en: "Download my data" }} reportable={false} /></a>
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
