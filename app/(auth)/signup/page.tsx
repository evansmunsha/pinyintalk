"use client";

import { signUpAction } from "@/app/actions/auth";
import { ToneTextInput } from "@/components/ToneTextInput";
import { V0Pair, V0Pinyin } from "@/components/V0Pair";
import { T } from "@/lib/ui-text";
import Link from "next/link";
import { useActionState, useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./signup.module.css";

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
    <main className={styles.signup}>
      <div className={styles.authWrap}>
        <Link className={styles.brand} href="/">Pinyin<span>Talk</span></Link>
        <div className={`${styles.card} ${styles.authCard}`}>
          <h1><V0Pair py="Kāi shǐ ba" en="Create your account" /></h1>
          <p className={styles.muted}>Create an account to save your phrases and practice.</p>
          <form action={formAction} className={styles.stack}>
            {state?.error && <p className={styles.error} role="alert">{state.error}</p>}
            <div className={styles.nameField}>
              <label htmlFor={nameInputId}>
                <V0Pair py="Nǐ de míng zi" en="Your name" />
              </label>
              <ToneTextInput
                value={name}
                onChange={setName}
                defaultOpen={false}
                wrapperClassName={styles.nameInputWrapper}
                toneKeyboardAppearance="v0"
                belowInput={<p id={nameHelpId} className={styles.nameHelp}>Use your name in any language. For pinyin tone marks, open the tone keyboard below.</p>}
                inputProps={{
                  id: nameInputId,
                  name: "name",
                  required: true,
                  disabled: pending,
                  autoComplete: "name",
                  "aria-describedby": nameHelpId,
                  className: styles.fieldInput,
                }}
              />
            </div>
            <label>
              <V0Pair py="Diàn zǐ yóu xiāng" en="Email" />
              <input className={styles.fieldInput} name="email" type="email" required disabled={pending} autoComplete="email" />
            </label>
            <label>
              <V0Pair py="Mì mǎ" en="Password" />
              <input className={styles.fieldInput} name="password" type="password" required minLength={8} disabled={pending} autoComplete="new-password" />
            </label>
            <p className={styles.muted}>Use at least 8 characters for your password.</p>
            <label className={styles.terms}>
              <input className={styles.termsCheckbox} name="acceptTerms" type="checkbox" required disabled={pending} />
              <span className={styles.termsCopy}>
                <span className={styles.termsPinyin}><V0Pinyin py={T.acceptTerms.py} /></span>
                <span className={styles.termsEnglish}>
                  I agree to the <Link href="/legal/terms">Terms of use</Link> and <Link href="/legal/privacy">Privacy policy</Link>.
                </span>
              </span>
            </label>
            <button className={`${styles.button} ${styles.primary} ${styles.submit}`} disabled={pending}>
              <V0Pair
                py={pending ? T.creating.py : "Zhù cè"}
                en={pending ? T.creating.en : "Create account"}
              />
            </button>
            <p className={`${styles.muted} ${styles.accountPrompt}`}>
              <V0Pair py={T.haveAccount.py} en={T.haveAccount.en} />
              <Link href="/signin"><V0Pair py="Dēng lù" en="Sign in" /></Link>
            </p>
          </form>
        </div>
      </div>
    </main>
  );
}
