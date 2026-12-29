import "server-only";
import { adminUserId } from "@/lib/admin";
import { containsLink } from "@/lib/links";
import prisma from "@/lib/prisma";

// The one place that decides who may share web links: approved teachers and the admin.
// If group owners get their own choice later, add it here.
export function mayShareLinks({ role, isAdmin }: { role: string | undefined; isAdmin: boolean }): boolean {
  return role === "teacher" || isAdmin;
}

export const LINK_ERROR = "Only teachers can share links. Please take the link out and try again.";

// Safety check before a text is saved. True means: this person wrote a link but may not share links.
// The database is only asked when there really is a link.
export async function linksBlocked(userId: string, texts: Array<string | null | undefined>): Promise<boolean> {
  if (!texts.some((text) => text && containsLink(text))) return false;
  const [user, adminId] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { role: true } }),
    adminUserId(),
  ]);
  return !mayShareLinks({ role: user?.role, isAdmin: adminId === userId });
}
