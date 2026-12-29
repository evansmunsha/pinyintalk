import "server-only";
import { cache } from "react";
import prisma from "@/lib/prisma";
import { ifReady } from "@/lib/new-tables";
import { removePhones } from "@/lib/phone-alerts";

// Security step, run on every signed in request: is this sign in still good?
// It stops working when the account was deleted or suspended, or when the password was changed afterwards.
export const isSessionValid = cache(async (userId: string, signedInAt: number): Promise<boolean> => {
  const user = await ifReady(
    () => prisma.user.findUnique({ where: { id: userId }, select: { accountState: { select: { suspendedAt: true, sessionsValidAfter: true } } } }),
    "not-ready" as const,
  );
  if (user === "not-ready") return true;
  if (!user || user.accountState?.suspendedAt) return false;
  const validAfter = user.accountState?.sessionsValidAfter;
  return !validAfter || signedInAt >= validAfter.getTime();
});

// True when the admin suspended this account.
export async function isSuspended(userId: string): Promise<boolean> {
  const state = await ifReady(() => prisma.accountState.findUnique({ where: { userId }, select: { suspendedAt: true } }), null);
  return Boolean(state?.suspendedAt);
}

// Signs the person out on every device. Used after a password reset or change.
export async function endOldSessions(userId: string): Promise<void> {
  const sessionsValidAfter = new Date();
  await ifReady(() => prisma.accountState.upsert({ where: { userId }, create: { userId, sessionsValidAfter }, update: { sessionsValidAfter } }), null);
  // Phones that are signed out must not show alerts any more.
  await removePhones(userId);
}
