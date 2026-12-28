import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Bi } from "@/components/Bi";
import { T } from "@/lib/ui-text";

// The one back link of the app. It only says "Back", never the name of a page.
export function BackLink({ href }: { href: string }) {
  return (
    <Link href={href} className="back-link">
      <ArrowLeft size={18} aria-hidden="true" />
      <Bi label={T.back} reportable={false} />
    </Link>
  );
}
