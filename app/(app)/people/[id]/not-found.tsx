import Link from "next/link";
import { Bi } from "@/components/Bi";
import { PROFILE } from "@/lib/ui-text";

export default function ProfileNotFound() {
  return (
    <div className="space-y-4 rounded-xl border border-stone-300 bg-white p-6 text-center">
      <h1 className="text-xl font-semibold"><Bi label={PROFILE.profileNotFound} /></h1>
      <Link href="/community" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-stone-300 px-4">
        <Bi label={PROFILE.backToCommunity} reportable={false} />
      </Link>
    </div>
  );
}
