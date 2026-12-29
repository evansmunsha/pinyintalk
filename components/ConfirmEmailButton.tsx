"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { confirmEmailAction } from "@/app/actions/account";
import { V0Pair } from "@/components/V0Pair";
import { orNetworkError } from "@/lib/safe-action";
import { errorLabel } from "@/lib/ui-text";

// The button on /verify-email that finishes the check.
export function ConfirmEmailButton({ token }: { token: string }) {
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function confirm() {
    setError("");
    start(async () => {
      const result = await orNetworkError(confirmEmailAction(token));
      if (result.ok) setDone(true);
      else setError(result.error);
    });
  }

  if (done) {
    return (
      <div className="stack">
        <p role="status"><V0Pair py="Yóuxiāng quèrèn le" en="Your email is confirmed" /></p>
        <Link href="/dashboard" className="button primary"><V0Pair py="Jìxù" en="Continue" /></Link>
      </div>
    );
  }
  return (
    <div className="stack">
      <div className="muted"><V0Pair py="Diǎn ànniǔ jiù wánchéng" en="Tap the button to finish." /></div>
      {error && <p className="auth-error" role="alert"><V0Pair py={errorLabel(error).py} en={error} /></p>}
      <button type="button" className="button primary" disabled={pending} onClick={confirm}>
        <V0Pair py={pending ? "Qǐng shāo děng…" : "Quèrèn"} en={pending ? "Please wait…" : "Confirm"} />
      </button>
    </div>
  );
}
