"use client";

import { Bi } from "@/components/Bi";
import { PROFILE } from "@/lib/ui-text";

export default function ProfileError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="space-y-4 rounded-xl border border-stone-300 bg-white p-6">
      <p role="alert"><Bi label={PROFILE.profileLoadError} align="start" /></p>
      <button type="button" onClick={reset} className="min-h-11 rounded-lg border border-stone-300 px-4">
        <Bi label={PROFILE.tryAgain} reportable={false} />
      </button>
    </div>
  );
}
