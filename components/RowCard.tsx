import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import type { Label } from "@/lib/ui-text";

type Props = {
  icon: LucideIcon;
  title: Label;
  /** One short line that says what will happen. */
  help?: Label;
  /** A number on the right, for example waiting requests. Zero shows nothing. */
  count?: number;
};

// The one card for a row of choices: icon, title, help line and an arrow. The whole card is one big button.
// The styles are under "Row cards" in app/globals.css. With href it opens a page. Without it, it is a submit button of a form.
export function RowCard({ href, icon: Icon, title, help, count, danger = false, file = false }: Props & { href?: string; danger?: boolean; /** The address is a plain file in public/, not a page of the app. */ file?: boolean }) {
  const inside = (
    <>
      <span className="row-card-icon"><Icon size={22} aria-hidden="true" /></span>
      <span className="row-card-words">
        <Bi label={title} reportable={false} />
        {help && <Help label={help} reportable={false} />}
      </span>
      {count ? <span className="row-card-count" aria-label={`${count} new`}>{count > 99 ? "99+" : count}</span> : null}
      <span className="row-card-arrow"><ChevronRight size={18} aria-hidden="true" /></span>
    </>
  );
  const className = `row-card${danger ? " row-card--danger" : ""}`;
  if (href && file) return <a href={href} className={className}>{inside}</a>;
  return href ? <Link href={href} className={className}>{inside}</Link> : <button type="submit" className={className}>{inside}</button>;
}

// Row cards under each other, always the same width and the same gap.
export function RowCards({ label, children }: { label: string; children: React.ReactNode }) {
  return <nav className="row-cards" aria-label={label}>{children}</nav>;
}
