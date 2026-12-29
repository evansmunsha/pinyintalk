import { AppLogo } from "@/components/AppLogo";
import { SiteFooter } from "@/components/SiteFooter";

// The frame around every legal page: a way back to the first page on top, links and the contact email below.
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="mx-auto max-w-3xl px-4 pt-6"><AppLogo /></header>
      {children}
      <SiteFooter />
    </>
  );
}
