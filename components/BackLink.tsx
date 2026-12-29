import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Bi } from "@/components/Bi";
import { T, type Label } from "@/lib/ui-text";

// The one back link of the app. It says "Back". Only the pages inside Settings use another word (see below).
export function BackLink({ href, label = T.back }: { href: string; label?: Label }) {
  return (
    <Link href={href} className="back-link">
      <ArrowLeft size={18} aria-hidden="true" />
      <Bi label={label} reportable={false} />
    </Link>
  );
}

// The link at the top of every Settings page.
export function BackToSettings() {
  return <BackLink href="/me/settings" label={{ py: "Huí dào shèzhì", en: "Back to Settings" }} />;
}
