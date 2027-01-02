"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { followEmailFromLinkAction } from "@/app/actions/notifications";
import { V0Pair } from "@/components/V0Pair";
import { orNetworkError } from "@/lib/safe-action";
import { errorLabel, FOLLOW_EMAIL } from "@/lib/ui-text";

// Switches the emails about followers off as soon as the page of the link opens, and offers to switch them on again.
// It happens in the browser, so a program that only checks the links of an email changes nothing.
export function FollowEmailOff({ userId, signature }: { userId: string; signature: string }) {
  const [on, setOn] = useState<boolean | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const started = useRef(false);

  function change(next: boolean) {
    setError("");
    start(async () => {
      const result = await orNetworkError(followEmailFromLinkAction(userId, signature, next));
      if (result.ok) setOn(next);
      else setError(result.error);
    });
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    change(false);
    // Only once, when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="stack">
      {error && <p className="auth-error" role="alert"><V0Pair py={errorLabel(error).py} en={error} /></p>}
      <div role="status">
        {on !== null ? <V0Pair {...(on ? FOLLOW_EMAIL.isOn : FOLLOW_EMAIL.isOff)} /> : !error && <V0Pair {...FOLLOW_EMAIL.working} />}
      </div>
      {on !== null || error ? (
        <button type="button" className="button" disabled={pending} onClick={() => change(on === false)}>
          <V0Pair {...(on === false ? FOLLOW_EMAIL.turnOn : FOLLOW_EMAIL.turnOff)} />
        </button>
      ) : null}
      {on !== null && <Link href="/" className="button primary"><V0Pair {...FOLLOW_EMAIL.open} /></Link>}
    </div>
  );
}
