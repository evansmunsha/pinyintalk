import "server-only";
import prisma from "@/lib/prisma";

// "I am 18 or older". The app saves only the day a person said yes, never an age or a birthday.
// The column User.adultConfirmedAt is new. These two steps read and write it in plain SQL, so nothing breaks while the column
// is not in the database: the row is read as a whole, and a missing column is simply not in it.

// "off" means the column is not there yet (or the person is gone). Then nobody is asked.
export async function adultState(userId: string): Promise<"yes" | "ask" | "off"> {
  const [row] = await prisma.$queryRaw<Array<{ ready: boolean; said: boolean }>>`
    SELECT jsonb_exists(to_jsonb(u), 'adultConfirmedAt') AS "ready", (to_jsonb(u) ->> 'adultConfirmedAt') IS NOT NULL AS "said"
    FROM "User" u WHERE u."id" = ${userId}`;
  if (!row?.ready) return "off";
  return row.said ? "yes" : "ask";
}

// Saves "yes" once. The first day stays.
export async function saveAdult(userId: string): Promise<void> {
  if ((await adultState(userId)) !== "ask") return;
  await prisma.$executeRaw`UPDATE "User" SET "adultConfirmedAt" = (NOW() AT TIME ZONE 'UTC') WHERE "id" = ${userId} AND "adultConfirmedAt" IS NULL`;
}
