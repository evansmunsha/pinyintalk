import { AppLogo } from "@/components/AppLogo";
import { BackLink } from "@/components/BackLink";
import { SiteFooter } from "@/components/SiteFooter";

// The frame around every legal page: a way back to the first page on top, the Back button, and the contact email below.
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="mx-auto max-w-3xl px-4 pt-6"><AppLogo /><div><BackLink href="/" /></div></header>
      {children}
      <SiteFooter />
    </>
  );
}
