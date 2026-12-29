import "server-only";
import { unstable_cache } from "next/cache";
import { containsContact } from "@/lib/contact-details";
import { containsLink } from "@/lib/links";
import prisma from "@/lib/prisma";

// Kind words from users on the first page and the About page. Only words that the person allowed (the tick)
// and the admin put on the first page are used. The words are never changed.

export const KIND_WORDS_TAG = "kind-words";
export const KIND_WORDS_MAX = 6;
export type KindWord = { id: string; text: string; firstName: string };

// Only the first name leaves the server. Strange names (a link, an email) are replaced.
function firstNameOf(name: string): string {
  const first = name.trim().split(/\s+/)[0] ?? "";
  return !first || containsLink(name) || containsContact(name) ? "A learner" : first;
}

// Remembered until the admin changes something or a person deletes their account.
const readKindWords = unstable_cache(
  async (): Promise<KindWord[]> => {
    const rows = await prisma.feedback.findMany({
      where: { kind: "kind", mayShow: true, status: "shown", user: { OR: [{ accountState: null }, { accountState: { suspendedAt: null } }] } },
      orderBy: { createdAt: "desc" },
      take: KIND_WORDS_MAX,
      select: { id: true, text: true, user: { select: { name: true } } },
    });
    return rows.map((row) => ({ id: row.id, text: row.text, firstName: firstNameOf(row.user.name) }));
  },
  ["kind-words"],
  { tags: [KIND_WORDS_TAG] },
);

// If the table is not there yet, or the database cannot answer, the section simply does not show.
export async function getKindWords(): Promise<KindWord[]> {
  try {
    return await readKindWords();
  } catch {
    return [];
  }
}
