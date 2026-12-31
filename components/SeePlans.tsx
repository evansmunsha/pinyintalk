import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Pair } from "@/components/pair";

// The gentle link beside a daily limit. Never a popup. The server decides if it may show (maySeePlans in lib/subscriptions.ts).
// "preview" is for the Admin room: it looks the same and does nothing.
export function SeePlans({ preview = false }: { preview?: boolean }) {
  const inside = <><Sparkles size={16} aria-hidden="true" /><Pair py="Kàn jìhuà" en="See plans" reportable={false} /></>;
  return preview ? <span className="see-plans">{inside}</span> : <Link href="/plans" className="see-plans" prefetch={false}>{inside}</Link>;
}
