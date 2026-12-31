import "server-only";
import prisma from "@/lib/prisma";
import { dayKey } from "@/lib/app-day";
import { limitsOf } from "@/lib/subscriptions";

// The day in Zambia, so this number and the Admin room count the same day.
const today = () => dayKey();

// Daily Mei message limit (shared by text chat and voice conversations). The number comes from the plan: Free is LIMITS.meiDailyMessages.
export async function meiRemaining(userId: string): Promise<number> {
  const [usage, { meiTalks }] = await Promise.all([prisma.meiUsage.findUnique({ where: { userId_day: { userId, day: today() } } }), limitsOf(userId)]);
  return Math.max(meiTalks - (usage?.count ?? 0), 0);
}

export async function bumpMeiUsage(userId: string): Promise<number> {
  const [updated, { meiTalks }] = await Promise.all([
    prisma.meiUsage.upsert({
      where: { userId_day: { userId, day: today() } },
      create: { userId, day: today(), count: 1 },
      update: { count: { increment: 1 } },
    }),
    limitsOf(userId),
  ]);
  return Math.max(meiTalks - updated.count, 0);
}
