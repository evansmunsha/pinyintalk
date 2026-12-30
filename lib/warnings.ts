import "server-only";
import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";

// Warnings from the admin: a warning about a post, and a post the admin removed. They are normal lines in the bell, with a mark
// in groupKey. "Clear all" takes them out of the bell but never deletes them. They stay under Settings, Account and security.

const MARK = "warning";
const CLEARED = "warning-cleared";

export const warningKey = () => `${MARK}:${randomUUID()}`;

// Warnings from before this mark existed are known by their first words.
const isWarning: Prisma.NotificationWhereInput = {
  type: "admin_message",
  OR: [{ groupKey: { startsWith: MARK } }, { message: { startsWith: "A warning about your post" } }, { message: { startsWith: "Your post was removed" } }],
};

/** Lines that may show in the bell: everything that is not a cleared warning. */
export const inBell: Prisma.NotificationWhereInput = { OR: [{ groupKey: null }, { groupKey: { not: CLEARED } }] };

// Takes lines out of the bell. Warnings are only hidden there, all other lines are deleted.
export async function clearLines(where: Prisma.NotificationWhereInput): Promise<void> {
  await prisma.$transaction([
    prisma.notification.updateMany({ where: { AND: [where, isWarning] }, data: { groupKey: CLEARED, readAt: new Date() } }),
    prisma.notification.deleteMany({ where: { AND: [where, inBell], NOT: isWarning } }),
  ]);
}

// The newest warnings of one person, for the page Account and security.
export const listWarnings = (userId: string) =>
  prisma.notification.findMany({ where: { AND: [{ userId }, isWarning] }, orderBy: { createdAt: "desc" }, take: 20, select: { id: true, message: true, createdAt: true } });
