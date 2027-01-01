"use client";

import { signUpAction } from "@/app/actions/auth";
import { AppLogo } from "@/components/AppLogo";
import { PasswordInput } from "@/components/PasswordInput";
import { ToneTextInput } from "@/components/ToneTextInput";
import { V0Pair, V0Pinyin } from "@/components/V0Pair";
import { T, errorLabel } from "@/lib/ui-text";
import Link from "next/link";
import { useActionState, useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";

// The form for a new account.
export default function SignUpPage() {
  const [state, formAction, pending] = useActionState(signUpAction, null);
  const router = useRouter();
  const [name, setName] = useState("");
  const nameInputId = useId();
  const nameHelpId = useId();

  useEffect(() => {
    if (state?.success) router.push("/onboarding");
  }, [state, router]);

  return (
    <main className="auth-wrap auth-page">
      <AppLogo />
      <div className="card auth-card">
        <h1><V0Pair py="Chuàngjiàn zhànghào" en="Create your account" /></h1>
        <div className="muted"><V0Pair py="Yǒu zhànghào jiù néng bǎocún duǎnyǔ" en="With an account you can save your phrases and practise." /></div>
        <form action={formAction} className="stack">
          {state?.error && (
            <p className="auth-error" role="alert">
              <V0Pair py={errorLabel(state.error).py} en={state.error} />
            </p>
          )}
          <div className="auth-name-field">
            <label htmlFor={nameInputId}>
              <V0Pair py="Nǐ de míngzi" en="Your name" />
            </label>
            <ToneTextInput
              value={name}
              onChange={setName}
              wrapperClassName="auth-name-input-wrapper"
              belowInput={
                <div id={nameHelpId} className="auth-name-help muted">
                  <V0Pair py="Shénme yǔyán dōu kěyǐ, bú yào hànzì" en="Your name in any language, no Chinese characters. For tone marks, tap the keyboard icon." />
                </div>
              }
              inputProps={{
                id: nameInputId,
                name: "name",
                required: true,
                maxLength: 80,
                disabled: pending,
                autoComplete: "name",
                "aria-describedby": nameHelpId,
                className: "field-input",
              }}
            />
          </div>
          <label>
            <V0Pair py="Diànzǐ yóuxiāng" en="Email" />
            <input
              className="field-input"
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
              className="field-input"
              name="password"
              required
              minLength={8}
              disabled={pending}
              autoComplete="new-password"
            />
          </label>
          <div className="muted"><V0Pair py="Mìmǎ zhìshǎo bā gè zìfú" en="Use at least 8 characters." /></div>
          <label className="auth-terms">
            <input
              className="auth-terms-checkbox"
              name="acceptTerms"
              type="checkbox"
              required
              disabled={pending}
            />
            <span className="auth-terms-copy">
              <span className="auth-terms-pinyin">
                <V0Pinyin py={T.acceptTerms.py} />
              </span>
              <span className="auth-terms-english">
                I am 18 or older and I accept the <Link href="/legal/terms">terms</Link> and the{" "}
                <Link href="/legal/privacy">privacy policy</Link>.
              </span>
            </span>
          </label>
          <button className="button primary auth-submit" disabled={pending}>
            <V0Pair
              py={pending ? T.creating.py : "Zhùcè"}
              en={pending ? T.creating.en : "Create account"}
            />
          </button>
          <p className="muted auth-account-prompt">
            <V0Pair py={T.haveAccount.py} en={T.haveAccount.en} />
            <Link href="/signin"><V0Pair py="Dēnglù" en="Sign in" /></Link>
          </p>
        </form>
      </div>
    </main>
  );
}
