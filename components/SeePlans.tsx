"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Pair } from "@/components/pair";
import { usePlansOpen } from "@/lib/live";

// The gentle link beside a daily limit. Never a popup. The server decides if it may show (maySeePlans in lib/subscriptions.ts).
// When the admin switches plans off, it disappears from open pages too, also from a message that is already on the screen.
// "preview" is for the Admin room: it looks the same and does nothing.
export function SeePlans({ preview = false }: { preview?: boolean }) {
  const open = usePlansOpen();
  if (!preview && open === false) return null;
  const inside = <><Sparkles size={16} aria-hidden="true" /><Pair py="Kàn jìhuà" en="See plans" reportable={false} /></>;
  return preview ? <span className="see-plans">{inside}</span> : <Link href="/plans" className="see-plans" prefetch={false}>{inside}</Link>;
}
