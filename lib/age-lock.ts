import "server-only";
import { randomUUID } from "node:crypto";
import { cache } from "react";
import { adminUserId } from "@/lib/admin";
import { logAdmin } from "@/lib/admin-log-write";
import { UNDER_AGE_DAYS } from "@/lib/config";
import { ifReady } from "@/lib/new-tables";
import { removePhones } from "@/lib/phone-alerts";
import prisma from "@/lib/prisma";

// Accounts of people under 18. The account is locked: the person sees one page (app/locked) and nothing else, and other people
// do not see their posts or profile. After UNDER_AGE_DAYS days a daily job removes it (app/api/cron/age-locks).
// Teachers and the admin are never locked, also when the columns say so.
// The columns User.underageAt and User.underageReason and the table AgeAppeal are new. They are read and written in plain SQL,
// and while they are not in the database, nobody is locked and nothing is removed.

const DAY = 86_400_000;

/** "said": the person told us. "text:name", "text:bio": a clear sign in what they wrote. Only the place is saved, never the words. */
export type LockReason = "said" | "text:name" | "text:bio";
export type Lock = { since: Date; reason: LockReason };

export const removalDay = (since: Date) => new Date(since.getTime() + UNDER_AGE_DAYS * DAY);
export const daysLeft = (since: Date) => Math.max(0, Math.ceil((removalDay(since).getTime() - Date.now()) / DAY));

// Everybody who is locked now. Asked once for each page.
const readLocks = cache(async (): Promise<Array<{ id: string; since: Date; reason: string | null }>> => {
  const rows = await ifReady(() => prisma.$queryRaw<Array<{ id: string; since: Date; reason: string | null }>>`
    SELECT "id", "underageAt" AS "since", "underageReason" AS "reason" FROM "User"
    WHERE "underageAt" IS NOT NULL AND "role"::text <> 'teacher' ORDER BY "underageAt" ASC`, []);
  if (rows.length === 0) return rows;
  const adminId = await adminUserId();
  return rows.filter((row) => row.id !== adminId);
});

const asLock = (row: { since: Date; reason: string | null }): Lock => ({ since: row.since, reason: row.reason === "text:name" || row.reason === "text:bio" ? row.reason : "said" });

// The lock of one person, or null. Every signed in request asks this, see lib/auth.ts.
export async function lockOf(userId: string): Promise<Lock | null> {
  const row = (await readLocks()).find((item) => item.id === userId);
  return row ? asLock(row) : null;
}

// The people whose posts, replies and profile nobody else sees now.
export async function lockedIds(): Promise<string[]> {
  return (await readLocks()).map((row) => row.id);
}

// Locks an account and gives true when it is locked now. The first day stays when it was locked before.
export async function lockAccount(userId: string, reason: LockReason): Promise<boolean> {
  if (userId === (await adminUserId())) return false;
  const changed = await ifReady(() => prisma.$executeRaw`
    UPDATE "User" SET "underageAt" = (NOW() AT TIME ZONE 'UTC'), "underageReason" = ${reason}
    WHERE "id" = ${userId} AND "underageAt" IS NULL AND "role"::text <> 'teacher'`, 0);
  if (!changed) return false;
  // The phones of this person get no more alerts.
  await removePhones(userId);
  await logAdmin("Account locked, under 18", `${userId}. ${reason === "said" ? "The person said so." : "A clear sign in the profile."}`);
  return true;
}

// Opens a locked account again: the admin believes the person is 18 or older.
export async function clearLock(userId: string): Promise<boolean> {
  const changed = await prisma.$executeRaw`
    UPDATE "User" SET "underageAt" = NULL, "underageReason" = NULL, "adultConfirmedAt" = COALESCE("adultConfirmedAt", NOW() AT TIME ZONE 'UTC')
    WHERE "id" = ${userId} AND "underageAt" IS NOT NULL`;
  if (!changed) return false;
  await answerAppeal(userId, "cleared");
  await logAdmin("Age lock cleared", userId);
  return true;
}

// ---------- "This is a mistake" ----------

export type Appeal = { about: string | null; text: string; createdAt: Date; answeredAt: Date | null; answer: string | null };

// The newest appeal since the lock. "off" when the table is not there yet.
export async function newestAppeal(userId: string, since: Date): Promise<Appeal | null | "off"> {
  const rows = await ifReady(() => prisma.$queryRaw<Appeal[]>`
    SELECT "about", "text", "createdAt", "answeredAt", "answer" FROM "AgeAppeal"
    WHERE "userId" = ${userId} AND "createdAt" >= ${since} ORDER BY "createdAt" DESC LIMIT 1`, "off" as const);
  return rows === "off" ? "off" : rows[0] ?? null;
}

// Saves an appeal. Only one can wait at a time, also after two quick taps. False when one is waiting already.
export async function saveAppeal(userId: string, about: string | null, text: string): Promise<boolean> {
  const added = await prisma.$executeRaw`
    INSERT INTO "AgeAppeal" ("id", "userId", "about", "text", "createdAt")
    SELECT ${randomUUID()}, ${userId}, ${about}, ${text}, NOW() AT TIME ZONE 'UTC'
    WHERE NOT EXISTS (SELECT 1 FROM "AgeAppeal" WHERE "userId" = ${userId} AND "answeredAt" IS NULL)`;
  return added > 0;
}

async function answerAppeal(userId: string, answer: "kept" | "cleared"): Promise<number> {
  return ifReady(() => prisma.$executeRaw`UPDATE "AgeAppeal" SET "answeredAt" = (NOW() AT TIME ZONE 'UTC'), "answer" = ${answer} WHERE "userId" = ${userId} AND "answeredAt" IS NULL`, 0);
}

// The admin read the appeal and the lock stays.
export async function keepLock(userId: string): Promise<boolean> {
  if (!(await answerAppeal(userId, "kept"))) return false;
  await logAdmin("Age lock kept", userId);
  return true;
}

// How many appeals wait for the admin.
export async function waitingAppeals(): Promise<number> {
  const rows = await ifReady(() => prisma.$queryRaw<Array<{ count: number }>>`
    SELECT COUNT(DISTINCT a."userId")::int AS "count" FROM "AgeAppeal" a JOIN "User" u ON u."id" = a."userId"
    WHERE a."answeredAt" IS NULL AND u."underageAt" IS NOT NULL`, []);
  return rows[0]?.count ?? 0;
}

export type LockedPerson = Lock & { id: string; name: string; appeal: Appeal | null };

// The list for the Admin room: people with a waiting appeal first, then the oldest lock. Null before the database push.
export async function lockedPeople(): Promise<LockedPerson[] | null> {
  const ready = await ifReady(() => prisma.$queryRaw`SELECT "underageAt" FROM "User" LIMIT 1`, null);
  if (ready === null) return null;
  const locks = await readLocks();
  const ids = locks.map((row) => row.id);
  if (ids.length === 0) return [];
  const [people, appeals] = await Promise.all([
    prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } }),
    ifReady(() => prisma.$queryRaw<Array<Appeal & { userId: string }>>`
      SELECT DISTINCT ON ("userId") "userId", "about", "text", "createdAt", "answeredAt", "answer" FROM "AgeAppeal" WHERE "userId" = ANY(${ids}) ORDER BY "userId", "createdAt" DESC`, []),
  ]);
  const names = new Map(people.map((person) => [person.id, person.name]));
  const byPerson = new Map(appeals.map((appeal) => [appeal.userId, appeal]));
  const list = locks.map((row) => {
    const appeal = byPerson.get(row.id);
    return { id: row.id, ...asLock(row), name: names.get(row.id) ?? "", appeal: appeal && appeal.createdAt >= row.since ? appeal : null };
  });
  const waits = (person: LockedPerson) => (person.appeal && !person.appeal.answeredAt ? 0 : 1);
  return list.sort((a, b) => waits(a) - waits(b) || a.since.getTime() - b.since.getTime());
}
