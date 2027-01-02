import "server-only";
import { randomUUID } from "node:crypto";
import prisma from "@/lib/prisma";

// Remembers that somebody used the app in the last 60 minutes. Only follow emails ask for it. It is one row for each person in the
// table for counters (AuthRateLimit), with only the time it ends. Nobody sees it, and old rows are removed like other counters.

const ACTIVE_MS = 60 * 60 * 1000;
// The mark is written again only when it is older than this, so an open page does not write all the time.
const AGAIN_MS = 10 * 60 * 1000;
const key = (userId: string) => `active:${userId}`;
// What this server wrote lately.
const written = new Map<string, number>();

// Called while a page opens and by the live check. A problem is only logged: nothing waits for it.
export async function markActive(userId: string): Promise<void> {
  const now = Date.now();
  if (now - (written.get(userId) ?? 0) < AGAIN_MS) return;
  if (written.size > 5000) written.clear();
  written.set(userId, now);
  try {
    await prisma.$executeRaw`
      INSERT INTO "AuthRateLimit" ("id", "key", "count", "resetAt") VALUES (${randomUUID()}, ${key(userId)}, 1, ${new Date(now + ACTIVE_MS)})
      ON CONFLICT ("key") DO UPDATE SET "resetAt" = EXCLUDED."resetAt" WHERE "AuthRateLimit"."resetAt" < ${new Date(now + ACTIVE_MS - AGAIN_MS)}`;
  } catch (error) {
    written.delete(userId);
    console.error("[active] could not be saved:", error instanceof Error ? error.name : "unknown");
  }
}

export async function wasActive(userId: string): Promise<boolean> {
  const row = await prisma.authRateLimit.findUnique({ where: { key: key(userId) }, select: { resetAt: true } });
  return Boolean(row && row.resetAt.getTime() > Date.now());
}
