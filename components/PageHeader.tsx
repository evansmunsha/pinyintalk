import type { ReactNode } from "react";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import type { Label } from "@/lib/ui-text";

// The top of a page: the way back, where am I, and one short line that says what the page is for.
export function PageHeader({ title, help, back, backLabel, id, children }: {
  title: Label;
  help?: Label;
  /** The page one step back. Leave it out on the pages of the main menu. */
  back?: string;
  backLabel?: Label;
  id?: string;
  /** Buttons that belong to the whole page. They sit right under the words. */
  children?: ReactNode;
}) {
  return (
    <header className="page-header">
      {back && <BackLink href={back} label={backLabel} />}
      <h1 id={id}><Bi label={title} /></h1>
      {help && <Help label={help} />}
      {children}
    </header>
  );
}

// The top of a page inside Settings.
export function SettingsHeader(props: { title: Label; help?: Label }) {
  return <PageHeader {...props} back="/me/settings" backLabel={{ py: "Huí dào shèzhì", en: "Back to Settings" }} />;
}
