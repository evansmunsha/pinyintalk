import "server-only";
import prisma from "@/lib/prisma";

/**
 * Database-backed rate limit counter. Memory-based counters do not survive
 * Vercel cold starts, so every auth limit uses this instead.
 *
 * - check(key, limit): read-only peek. Returns true when the caller is
 *   still allowed to try.
 * - hit(key, windowMs): increments the counter, opening a fresh window
 *   when needed.
 * - clear(key): removes the counter (used after a successful sign-in).
 */
export async function rateLimitAllows(key: string, limit: number): Promise<boolean> {
  const row = await prisma.authRateLimit.findUnique({ where: { key }, select: { count: true, resetAt: true } });
  if (!row) return true;
  if (row.resetAt.getTime() <= Date.now()) return true;
  return row.count < limit;
}

export async function rateLimitHit(key: string, windowMs: number): Promise<void> {
  const now = new Date();
  const existing = await prisma.authRateLimit.findUnique({ where: { key }, select: { id: true, count: true, resetAt: true } });
  if (!existing || existing.resetAt.getTime() <= now.getTime()) {
    await prisma.authRateLimit.upsert({
      where: { key },
      create: { key, count: 1, resetAt: new Date(now.getTime() + windowMs) },
      update: { count: 1, resetAt: new Date(now.getTime() + windowMs) },
    });
    return;
  }
  await prisma.authRateLimit.update({
    where: { key },
    data: { count: { increment: 1 } },
  });
}

export async function rateLimitClear(key: string): Promise<void> {
  try {
    await prisma.authRateLimit.delete({ where: { key } });
  } catch {
    // The row may already be gone. Nothing to clear.
  }
}
