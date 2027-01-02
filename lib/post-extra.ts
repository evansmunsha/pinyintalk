import "server-only";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";

// The picture of a post in a group, and the pin that keeps one post at the top of the group. Both are in the new table PostExtra,
// read and written only here, in plain SQL. While it is not in the database, no picture and no pin shows.

export type PostPicture = { url: string; alt: string; width: number; height: number };
export type PostExtra = { picture: PostPicture | null; pinned: boolean };

// The size of a picture is in its file name ("…-1200x800.webp"), so the page keeps the right room free before the picture comes.
export const pictureName = (id: string, width: number, height: number) => `${id}-${width}x${height}.webp`;
function asPicture(url: string | null, alt: string | null): PostPicture | null {
  const size = url && /-(\d{1,5})x(\d{1,5})\.webp$/.exec(url);
  return url && size ? { url, alt: alt ?? "", width: Number(size[1]), height: Number(size[2]) } : null;
}

export const postExtrasReady = async (): Promise<boolean> => (await ifReady(() => prisma.$queryRaw`SELECT 1 FROM "PostExtra" LIMIT 1`, null)) !== null;

export async function readPostExtras(questionIds: string[]): Promise<Map<string, PostExtra>> {
  if (questionIds.length === 0) return new Map();
  const rows = await ifReady(() => prisma.$queryRaw<Array<{ id: string; url: string | null; alt: string | null; pinned: boolean }>>`
    SELECT "questionId" AS "id", "pictureUrl" AS "url", "pictureAlt" AS "alt", "pinnedAt" IS NOT NULL AS "pinned" FROM "PostExtra" WHERE "questionId" = ANY(${questionIds})`, []);
  return new Map(rows.map((row) => [row.id, { picture: asPicture(row.url, row.alt), pinned: row.pinned }]));
}

// The pinned post of a group, or null.
export async function pinnedPostOf(groupId: string): Promise<string | null> {
  const rows = await ifReady(() => prisma.$queryRaw<Array<{ id: string }>>`
    SELECT e."questionId" AS "id" FROM "PostExtra" e JOIN "CommunityQuestion" q ON q."id" = e."questionId"
    WHERE q."groupId" = ${groupId} AND e."pinnedAt" IS NOT NULL ORDER BY e."pinnedAt" DESC LIMIT 1`, []);
  return rows[0]?.id ?? null;
}

// Pins one post of a group. The post that was pinned before goes back to its normal place.
export async function pinPost(groupId: string, questionId: string, pinned: boolean): Promise<void> {
  await prisma.$transaction([
    prisma.$executeRaw`UPDATE "PostExtra" SET "pinnedAt" = NULL WHERE "pinnedAt" IS NOT NULL AND "questionId" IN (SELECT "id" FROM "CommunityQuestion" WHERE "groupId" = ${groupId})`,
    ...(pinned ? [prisma.$executeRaw`
      INSERT INTO "PostExtra" ("questionId", "pinnedAt") VALUES (${questionId}, ${new Date()})
      ON CONFLICT ("questionId") DO UPDATE SET "pinnedAt" = EXCLUDED."pinnedAt"`] : []),
  ]);
}

// The address of the picture file of a post. Ask before the post is deleted, and delete the file after it.
export async function pictureOfPost(questionId: string): Promise<string | null> {
  const rows = await ifReady(() => prisma.$queryRaw<Array<{ url: string | null }>>`SELECT "pictureUrl" AS "url" FROM "PostExtra" WHERE "questionId" = ${questionId}`, []);
  return rows[0]?.url ?? null;
}
