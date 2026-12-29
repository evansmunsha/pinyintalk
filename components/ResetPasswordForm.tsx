"use client";

import Link from "next/link";
import { AppLogo } from "@/components/AppLogo";
import { useActionState } from "react";
import { resetPasswordAction } from "@/app/actions/auth";
import { PasswordInput } from "@/components/PasswordInput";
import { V0Pair } from "@/components/V0Pair";
import { errorLabel } from "@/lib/ui-text";

const DONE_MESSAGE = {
  py: "Mìmǎ yǐ gēnggǎi. Qǐng yòng xīn mìmǎ dēnglù.",
  en: "Your password has been changed. Please sign in with your new password.",
};

const INVALID_MESSAGE = {
  py: "Zhège liànjiē yǐ shīxiào huò yǐ shǐyòng.",
  en: "This reset link is missing, expired, or already used.",
};

// Chooses a new password. Opened from the link in the email.
export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(resetPasswordAction, null);

  if (!token) {
    return (
      <main className="auth-wrap auth-page">
        <AppLogo />
        <div className="card auth-card">
          <h1><V0Pair py="Liànjiē wúxiào" en="Link not valid" /></h1>
          <p className="auth-error" role="alert">
            <V0Pair py={INVALID_MESSAGE.py} en={INVALID_MESSAGE.en} />
          </p>
          <Link className="button primary" href="/forgot-password">
            <V0Pair py="Qǐngqiú xīn liànjiē" en="Ask for a new link" />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="auth-wrap auth-page">
      <AppLogo />
      <div className="card auth-card">
        <h1><V0Pair py="Xīn mìmǎ" en="Choose a new password" /></h1>
        {/* The form goes away when the new password is saved. */}
        {!state?.success && <div className="muted"><V0Pair py="Mìmǎ zhìshǎo bā gè zìfú" en="Use at least 8 characters." /></div>}
        {!state?.success && <form action={formAction} className="stack">
          <input type="hidden" name="token" value={token} />
          {state?.error && <p className="auth-error" role="alert"><V0Pair py={errorLabel(state.error).py} en={state.error} /></p>}
          <label>
            <V0Pair py="Xīn mìmǎ" en="New password" />
            <PasswordInput
              name="password"
              required
              minLength={8}
              maxLength={200}
              disabled={pending}
              autoComplete="new-password"
            />
          </label>
          <label>
            <V0Pair py="Zài shū yí cì xīn mìmǎ" en="Repeat the new password" />
            <PasswordInput
              name="passwordRepeat"
              required
              minLength={8}
              maxLength={200}
              disabled={pending}
              autoComplete="new-password"
            />
          </label>
          <button className="button primary" disabled={pending}>
            <V0Pair
              py={pending ? "Zhèngzài bǎocún…" : "Bǎocún xīn mìmǎ"}
              en={pending ? "Saving…" : "Save new password"}
            />
          </button>
        </form>}
        {state?.success && (
          <p className="auth-sent" role="status">
            <V0Pair py={DONE_MESSAGE.py} en={DONE_MESSAGE.en} />
          </p>
        )}
        {state?.success && (
          <Link className="button primary" href="/signin">
            <V0Pair py="Qù dēnglù" en="Go to sign in" />
          </Link>
        )}
      </div>
    </main>
  );
}
