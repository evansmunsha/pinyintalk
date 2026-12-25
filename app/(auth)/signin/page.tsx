"use client";

import { signInAction } from "@/app/actions/auth";
import { PasswordInput } from "@/components/PasswordInput";
import { V0Pair } from "@/components/V0Pair";
import { T, errorLabel } from "@/lib/ui-text";
import Link from "next/link";
import { useActionState } from "react";

export default function SignInPage() {
  const [state, formAction, pending] = useActionState(signInAction, null);
  const error = state?.error ? errorLabel(state.error) : null;

  return (
    <main className="auth-wrap auth-page">
      <Link className="brand" href="/">Pinyin<span>Talk</span></Link>
      <div className="card auth-card">
        <h1><V0Pair py="Huān yíng huí lái" en="Welcome back" /></h1>
        <p className="muted">Sign in with the email and password you used to create your account.</p>
        <form action={formAction} className="stack">
          {error && (
            <p className="auth-error" role="alert">
              <V0Pair py={error.py} en={state?.error ?? ""} />
            </p>
          )}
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
          <label>
            <V0Pair py="Mì mǎ" en="Password" />
            <PasswordInput
              name="password"
              required
              disabled={pending}
              autoComplete="current-password"
            />
          </label>
          <p className="auth-forgot">
            <Link href="/forgot-password"><V0Pair py="Wàngjì mìmǎ?" en="Forgot password?" /></Link>
          </p>
          <button className="button primary" disabled={pending}>
            <V0Pair
              py={pending ? T.signingIn.py : "Dēng lù"}
              en={pending ? T.signingIn.en : "Sign in"}
            />
          </button>
        </form>
        <p className="muted">
          New to Pinyin Talk? <Link href="/signup">Create an account</Link>
        </p>
      </div>
    </main>
  );
}
