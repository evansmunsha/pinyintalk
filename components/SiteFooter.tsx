import { ContactEmail } from "@/components/ContactEmail";

// The bottom of the About and legal pages. The links to these pages are only on the first page of the site (app/page.tsx).
export function SiteFooter() {
  return (
    <footer className="pt-site-footer border-t border-stone-200">
      <p className="py-4 text-center text-help"><ContactEmail /></p>
    </footer>
  );
}
