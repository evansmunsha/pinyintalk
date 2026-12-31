import "server-only";
import { randomUUID } from "node:crypto";
import prisma from "@/lib/prisma";

// Counters kept in the database (table AuthRateLimit), one row per key.
// Counters in memory do not work on Vercel, because the memory is lost on every cold start.

type Counter = { count: number; resetAt: Date };

// Adds one to a counter and returns the new count. It is a single database step,
// so many requests at the same moment are all counted.
async function addOne(key: string, windowMs: number): Promise<Counter> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMs);
  const rows = await prisma.$queryRaw<Counter[]>`
    INSERT INTO "AuthRateLimit" ("id", "key", "count", "resetAt")
    VALUES (${randomUUID()}, ${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "AuthRateLimit"."resetAt" <= ${now} THEN 1 ELSE "AuthRateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "AuthRateLimit"."resetAt" <= ${now} THEN ${resetAt} ELSE "AuthRateLimit"."resetAt" END
    RETURNING "count", "resetAt"`;
  // Now and then, remove old counters so the table stays small.
  if (Math.random() < 0.01) await prisma.authRateLimit.deleteMany({ where: { resetAt: { lt: now } } });
  return rows[0];
}

// Looks without counting. True when another try is still allowed.
export async function rateLimitAllows(key: string, limit: number): Promise<boolean> {
  const row = await prisma.authRateLimit.findUnique({ where: { key }, select: { count: true, resetAt: true } });
  return !row || row.resetAt.getTime() <= Date.now() || row.count < limit;
}

// Counts one try.
export async function rateLimitHit(key: string, windowMs: number): Promise<void> {
  await addOne(key, windowMs);
}

// Counts one request and says whether it is allowed. Used by the Mei, voice and upload routes.
export async function rateLimitTake(key: string, limit: number, windowMs: number) {
  const row = await addOne(key, windowMs);
  return { allowed: row.count <= limit, count: row.count, retryAfterSeconds: Math.max(1, Math.ceil((row.resetAt.getTime() - Date.now()) / 1000)) };
}

// Takes one away again, when the thing that was counted did not work.
export async function rateLimitGiveBack(key: string): Promise<void> {
  await prisma.$executeRaw`UPDATE "AuthRateLimit" SET "count" = GREATEST("count" - 1, 0) WHERE "key" = ${key}`;
}

// Forgets a counter, for example after a correct sign in.
export async function rateLimitClear(key: string): Promise<void> {
  await prisma.authRateLimit.deleteMany({ where: { key } });
}
