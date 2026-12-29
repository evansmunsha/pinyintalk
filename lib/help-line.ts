import { numberInPinyin } from "@/lib/dates";
import type { Label } from "@/lib/ui-text";

// "Three people" in pinyin. One is "yí", two is "liǎng".
const people = (count: number) => `${count === 1 ? "yí" : count === 2 ? "liǎng" : count < 100 ? numberInPinyin(count) : count} gè rén`;

// Counts how many different people answered a post. The owner's own replies do not count.
export function countHelpers(ownerId: string, replies: Array<{ id: string; teacherId: string | null }>): number {
  return new Set(replies.filter((reply) => reply.teacherId !== ownerId).map((reply) => reply.teacherId ?? reply.id)).size;
}

// The small encouragement under a person's own post, or null when nobody helped yet. Only the owner may see it.
export function helpLine(answered: number, listened: number): Label | null {
  const parts: Label[] = [];
  if (answered > 0) parts.push({ py: `${people(answered)} huídá le nǐ`, en: `${answered} ${answered === 1 ? "person" : "people"} answered you` });
  if (listened > 0) parts.push({ py: `${people(listened)} tīng le nǐ de yǔyīn`, en: `${listened} ${listened === 1 ? "person" : "people"} listened and gave you feedback` });
  if (parts.length === 0) return null;
  const py = parts.map((part) => part.py).join(" · ");
  return { py: py.charAt(0).toUpperCase() + py.slice(1), en: parts.map((part) => part.en).join(" · ") };
}
