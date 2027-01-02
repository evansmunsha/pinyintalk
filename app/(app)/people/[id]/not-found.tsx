import Link from "next/link";
import { Bi } from "@/components/Bi";
import { PROFILE } from "@/lib/ui-text";

export default function ProfileNotFound() {
  return (
    <div className="space-y-4 rounded-lg border border-stone-300 bg-white p-6 text-center">
      <h1 className="text-section font-semibold"><Bi label={PROFILE.profileNotFound} /></h1>
      <Link href="/community" className="button">
        <Bi label={PROFILE.backToCommunity} reportable={false} />
      </Link>
    </div>
  );
}
