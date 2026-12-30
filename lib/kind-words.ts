import "server-only";
import { unstable_cache } from "next/cache";
import { containsContact } from "@/lib/contact-details";
import { containsLink } from "@/lib/links";
import { lockedIds } from "@/lib/age-lock";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";

// Kind words from users on the first page and the About page. Only words that the person allowed (the tick)
// and the admin put on the first page are used. The words are never changed.

export const KIND_WORDS_TAG = "kind-words";
export const KIND_WORDS_MAX = 6;
export type KindWord = { id: string; text: string; firstName: string };

// The name under kind words: the one the person chose, or else the first word of the account name.
// Nothing else leaves the server. Strange names (a link, an email) are replaced.
export function shownName(chosen: string | null | undefined, accountName: string): string {
  const name = chosen?.trim() || (accountName.trim().split(/\s+/)[0] ?? "");
  return !name || containsLink(chosen || accountName) || containsContact(chosen || accountName) ? "A learner" : name;
}

// The chosen names of these messages. They are read apart, because the field is not there before the database push.
export async function chosenNames(feedbackIds: string[]): Promise<Map<string, string>> {
  const rows = await ifReady(() => prisma.feedback.findMany({ where: { id: { in: feedbackIds }, showName: { not: null } }, select: { id: true, showName: true } }), []);
  const names = new Map<string, string>();
  for (const row of rows) if (row.showName) names.set(row.id, row.showName);
  return names;
}

// Remembered until the admin changes something, a person deletes their account, or an account is locked (under 18).
const readKindWords = unstable_cache(
  async (): Promise<KindWord[]> => {
    const rows = await prisma.feedback.findMany({
      where: { kind: "kind", mayShow: true, status: "shown", userId: { notIn: await lockedIds() }, user: { OR: [{ accountState: null }, { accountState: { suspendedAt: null } }] } },
      orderBy: { createdAt: "desc" },
      take: KIND_WORDS_MAX,
      select: { id: true, text: true, user: { select: { name: true } } },
    });
    const names = await chosenNames(rows.map((row) => row.id));
    return rows.map((row) => ({ id: row.id, text: row.text, firstName: shownName(names.get(row.id), row.user.name) }));
  },
  ["kind-words"],
  { tags: [KIND_WORDS_TAG] },
);

// The kind words of one person, for the list under Send feedback. Only they see it.
export async function myKindWords(userId: string): Promise<{ id: string; text: string; mayShow: boolean; onFirstPage: boolean }[]> {
  const rows = await ifReady(() => prisma.feedback.findMany({ where: { userId, kind: "kind" }, orderBy: { createdAt: "desc" }, take: 20, select: { id: true, text: true, mayShow: true, status: true } }), []);
  return rows.map((row) => ({ id: row.id, text: row.text, mayShow: row.mayShow, onFirstPage: row.mayShow && row.status === "shown" }));
}

// If the table is not there yet, or the database cannot answer, the section simply does not show.
export async function getKindWords(): Promise<KindWord[]> {
  try {
    return await readKindWords();
  } catch {
    return [];
  }
}
