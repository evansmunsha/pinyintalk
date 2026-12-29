import { CONTACT_EMAIL } from "@/lib/contact";
import { splitLinks } from "@/lib/links";

// Finds email addresses and phone numbers in text that people write. No server code here.
// Who may write them is decided in lib/link-permission.ts.

const EMAIL = /[\w.+-]+\s?@\s?[\w-]+(?:\.[\w-]+)+/;
// Dates like 2026-12-29 or 29/12/2026 have many digits too, but they are fine.
const DATE = /\b(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{4})\b/g;
// Seven or more digits in a row, with at most two spaces, dots, dashes or brackets between them.
const DIGITS = /\+?\(?\d(?:[\s().-]{0,2}\d){6,}/g;

// True when a run of digits looks like a phone number, and not like counting (1 2 3 4 5 6 7 8 9).
function looksLikePhone(run: string): boolean {
  const count = run.replace(/\D/g, "").length;
  const longest = Math.max(...run.split(/\D+/).map((group) => group.length));
  if (run.startsWith("+")) return longest >= 2;
  return count >= 9 && count <= 15 && (longest >= 3 || (/^\(?0/.test(run) && longest >= 2));
}

// True when a text has an email address or a phone number in it.
// The app's own contact email is allowed. Numbers inside a web link do not count.
export function containsContact(text: string): boolean {
  const clean = text.normalize("NFKC").replace(/[\u200B-\u200F\u2060\uFEFF\u00AD]/g, "").replaceAll(CONTACT_EMAIL, " ");
  if (EMAIL.test(clean)) return true;
  const words = splitLinks(clean).filter((part) => !part.href).map((part) => part.text).join(" ");
  return (words.replace(DATE, "; ").match(DIGITS) ?? []).some(looksLikePhone);
}
