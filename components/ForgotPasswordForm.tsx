"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordResetAction } from "@/app/actions/auth";
import { V0Pair } from "@/components/V0Pair";

const SENT_MESSAGE = {
  py: "Rúguǒ nà ge yóuxiāng yǒu zhànghào, wǒmen yǐjīng fāsòng le liànjiē.",
  en: "If that email has an account, we have sent a link.",
};

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordResetAction, null);

  return (
    <main className="auth-wrap auth-page">
      <Link className="brand" href="/">Pinyin<span>Talk</span></Link>
      <div className="card auth-card">
        <h1><V0Pair py="Wàngjì mìmǎ" en="Forgot password" /></h1>
        <p className="muted">
          Type your email. We will send you a link to choose a new password.
        </p>
        <form action={formAction} className="stack">
          {state?.error && <p className="auth-error" role="alert">{state.error}</p>}
          <label>
            <V0Pair py="Diàn zǐ yóuxiāng" en="Email" />
            <input
              name="email"
              type="email"
              required
              maxLength={254}
              disabled={pending}
              autoComplete="email"
            />
          </label>
          <button className="button primary" disabled={pending}>
            <V0Pair
              py={pending ? "Zhèngzài fāsòng…" : "Fāsòng liànjiē"}
              en={pending ? "Sending…" : "Send reset link"}
            />
          </button>
        </form>
        {state?.sent && (
          <p className="auth-sent" role="status">
            <V0Pair py={SENT_MESSAGE.py} en={SENT_MESSAGE.en} />
          </p>
        )}
        <p className="muted">
          <Link href="/signin"><V0Pair py="Huí dēng lù" en="Back to sign in" /></Link>
        </p>
      </div>
    </main>
  );
}
