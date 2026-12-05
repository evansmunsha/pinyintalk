import { Bi } from "@/components/Bi";
import { PROFILE } from "@/lib/ui-text";

export default function LoadingProfile() {
  return (
    <div className="mx-auto w-full max-w-5xl" role="status" aria-live="polite">
      <div className="mb-4"><Bi label={PROFILE.loading} align="start" /></div>
      <div className="grid gap-5 md:grid-cols-[36%_1fr]" aria-hidden="true">
        <div className="h-64 animate-pulse rounded-xl border border-stone-300 bg-white" />
        <div className="h-80 animate-pulse rounded-xl border border-stone-300 bg-white" />
      </div>
    </div>
  );
}
