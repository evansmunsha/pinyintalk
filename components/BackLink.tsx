"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { MouseEvent } from "react";
import { Bi } from "@/components/Bi";
import { cameFromInside } from "@/lib/came-from";
import { T, type Label } from "@/lib/ui-text";

// The one Back button of the app. It goes back to the page the person really came from.
// "href" is only used when there is no such page, for example when the page was opened from a link or a phone alert.
export function BackLink({ href, label = T.back }: { href: string; label?: Label }) {
  const router = useRouter();

  function goBack(event: MouseEvent) {
    // Somebody who opens the link in a new tab gets the normal page.
    if (event.metaKey || event.ctrlKey || event.shiftKey || !cameFromInside()) return;
    event.preventDefault();
    router.back();
  }

  return (
    <Link href={href} className="back-link" onClick={goBack}>
      <ArrowLeft size={18} aria-hidden="true" />
      <Bi label={label} reportable={false} />
    </Link>
  );
}
