import { CONTACT_EMAIL } from "@/lib/contact";

// The contact email as a link that opens the mail app. The address is set in one place: lib/contact.ts.
export function ContactEmail() {
  return <a href={`mailto:${CONTACT_EMAIL}`} className="contact-email">{CONTACT_EMAIL}</a>;
}
