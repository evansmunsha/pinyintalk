import { Bi } from "@/components/Bi";

/**
 * Shared loading skeleton used by the loading.tsx files of app pages.
 * Same simple style as the existing loading screens: a bilingual
 * "loading" label plus pulsing grey placeholder blocks.
 */
export function PageLoading({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4" role="status" aria-live="polite">
      <div>
        <Bi label={{ py: "Zhèngzài jiāzài…", en: "Loading…" }} align="start" />
      </div>
      <div className="h-8 w-40 animate-pulse" style={{ borderRadius: "8px", background: "var(--raised)" }} />
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="h-16 animate-pulse"
          style={{ borderRadius: "8px", background: "var(--card)", border: "1px solid var(--line)" }}
        />
      ))}
    </div>
  );
}
