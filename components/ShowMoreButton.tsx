"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { Bi } from "@/components/Bi";

// Shows more posts on the same page. The number is kept in the address, so the longer list stays
// after a reply or after coming back from a profile. The page does not jump to the top.
export function ShowMoreButton({ href }: { href: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button type="button" className="button" disabled={pending} onClick={() => start(() => router.replace(href, { scroll: false }))}>
      <ChevronDown size={16} aria-hidden="true" />
      <Bi label={pending ? { py: "Zhèngzài jiāzài", en: "Loading…" } : { py: "Kàn gèng duō", en: "Show more" }} reportable={false} />
    </button>
  );
}
