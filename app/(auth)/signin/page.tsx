"use client";

import { signInAction } from "@/app/actions/auth";
import { V0Pair } from "@/components/V0Pair";
import { T } from "@/lib/ui-text";
import Link from "next/link";
import { useActionState } from "react";
import styles from "./signin.module.css";

export default function SignInPage() {
  const [state, formAction, pending] = useActionState(signInAction, null);

  return (
    <main className={styles.signin}>
      <div className={styles.authWrap}>
        <Link className={styles.brand} href="/">Pinyin<span>Talk</span></Link>
        <div className={`${styles.card} ${styles.authCard}`}>
          <h1><V0Pair py="Huān yíng huí lái" en="Welcome back" /></h1>
          <p className={styles.muted}>Sign in with the email and password you used to create your account.</p>
          <form action={formAction} className={styles.stack}>
            {state?.error && <p className={styles.error} role="alert">{state.error}</p>}
            <label>
              <V0Pair py="Diàn zǐ yóu xiāng" en="Email" />
              <input name="email" type="email" required disabled={pending} autoComplete="email" />
            </label>
            <label>
              <V0Pair py="Mì mǎ" en="Password" />
              <input name="password" type="password" required disabled={pending} autoComplete="current-password" />
            </label>
            <button className={`${styles.button} ${styles.primary}`} disabled={pending}>
              <V0Pair
                py={pending ? T.signingIn.py : "Dēng lù"}
                en={pending ? T.signingIn.en : "Sign in"}
              />
            </button>
          </form>
          <p className={styles.muted}>
            New to Pinyin Talk? <Link href="/signup">Create an account</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
