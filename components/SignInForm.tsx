"use client";

import { signInAction } from "@/app/actions/auth";
import { AppLogo } from "@/components/AppLogo";
import { PasswordInput } from "@/components/PasswordInput";
import { V0Pair } from "@/components/V0Pair";
import { T, errorLabel } from "@/lib/ui-text";
import Link from "next/link";
import { useActionState } from "react";

// The sign in form. "next" is the page to open after it, for example a shared group.
export function SignInForm({ next }: { next: string | null }) {
  const [state, formAction, pending] = useActionState(signInAction, null);
  const error = state?.error ? errorLabel(state.error) : null;

  return (
    <main className="auth-wrap auth-page">
      <AppLogo />
      <div className="card auth-card">
        <h1><V0Pair py="Huānyíng huílái" en="Welcome back" /></h1>
        <div className="muted"><V0Pair py="Yòng nǐ de yóuxiāng hé mìmǎ dēnglù" en="Use the email and password of your account." /></div>
        <form action={formAction} className="stack">
          {next && <input type="hidden" name="next" value={next} />}
          {error && (
            <p className="auth-error" role="alert">
              <V0Pair py={error.py} en={state?.error ?? ""} />
            </p>
          )}
          <label>
            <V0Pair py="Diànzǐ yóuxiāng" en="Email" />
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
            <V0Pair py="Mìmǎ" en="Password" />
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
              py={pending ? T.signingIn.py : "Dēnglù"}
              en={pending ? T.signingIn.en : "Sign in"}
            />
          </button>
        </form>
        <p className="muted auth-account-prompt">
          <V0Pair py="Hái méiyǒu zhànghào?" en="New to Pinyin Talk?" />
          <Link href="/signup"><V0Pair py="Zhùcè" en="Create an account" /></Link>
        </p>
      </div>
    </main>
  );
}
