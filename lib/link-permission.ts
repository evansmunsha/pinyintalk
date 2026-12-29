import "server-only";
import { adminUserId } from "@/lib/admin";
import { containsContact } from "@/lib/contact-details";
import { containsLink } from "@/lib/links";
import prisma from "@/lib/prisma";

// The one place that decides who may share web links: approved teachers and the admin.
// If group owners get their own choice later, add it here.
export function mayShareLinks({ role, isAdmin }: { role: string | undefined; isAdmin: boolean }): boolean {
  return role === "teacher" || isAdmin;
}

export const LINK_ERROR = "Only teachers can share links. Please take the link out and try again.";

export const CONTACT_ERROR = "Please do not write email addresses or phone numbers here. Take it out and try again.";

// Safety check before a public text is saved: posts, replies, groups, profiles, corrections and feedback.
// It gives the message to show, or null when the text is fine. Links are for teachers and the admin,
// contact details only for the admin. The database is only asked when something was found.
export async function textProblem(userId: string, texts: Array<string | null | undefined>): Promise<string | null> {
  const written = texts.filter((text): text is string => Boolean(text));
  const hasLink = written.some(containsLink);
  const hasContact = written.some(containsContact);
  if (!hasLink && !hasContact) return null;
  const [user, adminId] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { role: true } }),
    adminUserId(),
  ]);
  const isAdmin = adminId === userId;
  if (hasLink && !mayShareLinks({ role: user?.role, isAdmin })) return LINK_ERROR;
  return hasContact && !isAdmin ? CONTACT_ERROR : null;
}

// The same check for private messages and invitations. There, only links are stopped.
// True means: this person wrote a link but may not share links.
export async function linksBlocked(userId: string, texts: Array<string | null | undefined>): Promise<boolean> {
  if (!texts.some((text) => text && containsLink(text))) return false;
  const [user, adminId] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { role: true } }),
    adminUserId(),
  ]);
  return !mayShareLinks({ role: user?.role, isAdmin: adminId === userId });
}
