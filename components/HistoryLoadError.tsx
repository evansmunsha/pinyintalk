"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bi } from "@/components/Bi";

// Shown when a saved conversation cannot be opened.
export function HistoryLoadError({ timedOut }: { timedOut: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <section role="alert" className="space-y-3 rounded-lg bg-amber-50 p-4 text-amber-950">
      <h1 className="text-section font-semibold">
        <Bi
          label={timedOut
            ? { py: "Duìhuà dǎkāi tài màn le", en: "This conversation is taking too long to open." }
            : { py: "Wèi néng dǎkāi duìhuà", en: "This conversation could not be opened." }}
          align="start"
        />
      </h1>
      <p className="text-help">
        <Bi label={{ py: "Qǐng jiǎnchá wǎngluò hòu zài shì yí cì.", en: "Check your connection, then try again." }} align="start" />
      </p>
      <button
        type="button"
        disabled={pending}
        onClick={() => start(() => router.refresh())}
        className="min-h-12 rounded-lg bg-teal-700 px-5 text-white disabled:opacity-60"
      >
        <Bi label={{ py: pending ? "Zhèngzài chóngxīn jiāzài" : "Zài shì yí cì", en: pending ? "Retrying…" : "Retry" }} />
      </button>
    </section>
  );
}
