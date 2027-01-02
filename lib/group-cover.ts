import "server-only";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";

// The cover picture of a group: two new columns of CommunityGroup, read and written only here, in plain SQL.
// While they are not in the database, every group shows the calm default cover and nobody can add a picture.

export type Cover = { url: string; alt: string | null };

// The covers of these groups. Groups without a picture are not in the list. Null before the database push.
export async function readCovers(groupIds: string[]): Promise<Map<string, Cover> | null> {
  if (groupIds.length === 0) return new Map();
  const rows = await ifReady(() => prisma.$queryRaw<Array<{ id: string; url: string; alt: string | null }>>`
    SELECT "id", "coverUrl" AS "url", "coverAlt" AS "alt" FROM "CommunityGroup" WHERE "coverUrl" IS NOT NULL AND "id" = ANY(${groupIds})`, null);
  return rows && new Map(rows.map(({ id, url, alt }) => [id, { url, alt }]));
}

export const coversReady = async (): Promise<boolean> => (await ifReady(() => prisma.$queryRaw`SELECT "coverUrl", "coverAlt" FROM "CommunityGroup" LIMIT 1`, null)) !== null;

// Saves a new cover, or takes it away with null. It gives the address of the old file, so the caller can delete that file.
export async function saveCover(groupId: string, cover: Cover | null): Promise<string | null> {
  const old = (await prisma.$queryRaw<Array<{ url: string | null }>>`SELECT "coverUrl" AS "url" FROM "CommunityGroup" WHERE "id" = ${groupId}`)[0]?.url ?? null;
  await prisma.$executeRaw`UPDATE "CommunityGroup" SET "coverUrl" = ${cover?.url ?? null}, "coverAlt" = ${cover?.alt ?? null} WHERE "id" = ${groupId}`;
  return old === cover?.url ? null : old;
}
