"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Bi } from "@/components/Bi";
import { T } from "@/lib/ui-text";

/**
 * Shared friendly error screen used by the error.tsx files of app pages.
 * Shows a short bilingual message, a Try again button, and a link back
 * to the dashboard. Uses CSS variables so it works in light and dark mode.
 */
export function PageError({ reset }: { reset: () => void }) {
  return (
    <section
      aria-labelledby="page-error-title"
      className="mx-auto flex w-full max-w-md flex-col items-center gap-4 p-6 text-center"
      style={{
        border: "1px solid var(--line)",
        borderRadius: "8px",
        background: "var(--card)",
        color: "var(--text)",
      }}
    >
      <AlertTriangle size={26} aria-hidden="true" style={{ color: "var(--muted)" }} />
      <h1 id="page-error-title">
        <Bi label={T.oops} />
      </h1>
      <p>
        <Bi label={{ py: "Zhè yè miàn dǎ bù kāi, qǐng zài shì yī cì.", en: "This page could not load. Please try again." }} />
      </p>
      <div className="flex w-full flex-wrap gap-2">
        <button
          type="button"
          onClick={reset}
          className="flex min-h-11 flex-1 items-center justify-center px-4"
          style={{
            border: "1px solid var(--green)",
            borderRadius: "8px",
            background: "var(--green)",
            color: "var(--bg)",
          }}
        >
          <Bi label={T.tryAgain} />
        </button>
        <Link
          href="/dashboard"
          className="flex min-h-11 flex-1 items-center justify-center px-4"
          style={{
            border: "1px solid var(--line)",
            borderRadius: "8px",
            background: "var(--raised)",
            color: "var(--text)",
            textDecoration: "none",
          }}
        >
          <Bi label={{ py: "Huí zhǔyè", en: "Go to Home" }} />
        </Link>
      </div>
    </section>
  );
}
