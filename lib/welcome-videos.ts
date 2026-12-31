import "server-only";
import { randomUUID } from "node:crypto";
import { del, get, head, list, put } from "@vercel/blob";
import { unstable_cache } from "next/cache";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { clock, TEACHING_VIDEO_MAX_BYTES, THUMB_MAX_BYTES } from "@/lib/teaching-video-rules";
import { signedPlayUrl, VIDEO_TYPES, videoToken } from "@/lib/video";
import type { WelcomePlace, WelcomeVideoItem } from "@/lib/welcome-video-rules";

// Short videos of the owner that explain something. Only the admin adds them. They are not posts: no likes, comments or sharing.
// The files are in the private store of the application videos (VIDEO_READ_WRITE_TOKEN), in their own folder.
// The tables WelcomeVideo and WelcomeVideoHide are new, so they are read and written in plain SQL. Until they are there, nothing shows.

export const WELCOME_TAG = "welcome-videos";
const FOLDER = "welcome-videos/";
export const welcomeFolder = (adminId: string) => `${FOLDER}${adminId}/`;

type Row = { id: string; titlePy: string; titleEn: string; place: string; path: string; thumbPath: string | null; captions: string | null; bytes: number; seconds: number; shown: boolean; createdAt: Date };
export type WelcomeVideoRow = Row;

const item = (row: Pick<Row, "id" | "titlePy" | "titleEn" | "seconds" | "thumbPath"> & { hasCaptions: boolean }): WelcomeVideoItem => ({
  id: row.id, title: { py: row.titlePy, en: row.titleEn }, length: clock(row.seconds), captions: row.hasCaptions,
  thumb: row.thumbPath ? `/api/welcome-video/${row.id}/thumb?v=${row.thumbPath.slice(-16, -4)}` : null,
});

// The video for the first page: the newest one that is switched on. Remembered until the admin changes something.
const readLanding = unstable_cache(async (): Promise<WelcomeVideoItem | null> => {
  const [row] = await prisma.$queryRaw<Array<Row & { hasCaptions: boolean }>>`
    SELECT "id", "titlePy", "titleEn", "seconds", "thumbPath", ("captions" IS NOT NULL) AS "hasCaptions" FROM "WelcomeVideo"
    WHERE "shown" AND "place" = 'landing' ORDER BY "createdAt" DESC LIMIT 1`;
  return row ? item(row) : null;
}, ["welcome-landing"], { tags: [WELCOME_TAG] });

export async function landingVideo(): Promise<WelcomeVideoItem | null> {
  if (!videoToken()) return null;
  try {
    return await readLanding();
  } catch {
    // No table yet, or no database: the button simply does not show.
    return null;
  }
}

// The videos for these places that this person has not hidden, newest first. No table, no store or no video that is on: an empty list,
// so no page ever shows an empty card.
async function videosFor(userId: string, places: WelcomePlace[]): Promise<Array<WelcomeVideoItem & { place: string }>> {
  if (!videoToken()) return [];
  const rows = await ifReady(() => prisma.$queryRaw<Array<Row & { hasCaptions: boolean }>>`
    SELECT v."id", v."place", v."titlePy", v."titleEn", v."seconds", v."thumbPath", (v."captions" IS NOT NULL) AS "hasCaptions" FROM "WelcomeVideo" v
    WHERE v."shown" AND v."place" IN (${Prisma.join(places)}) AND NOT EXISTS (SELECT 1 FROM "WelcomeVideoHide" h WHERE h."videoId" = v."id" AND h."userId" = ${userId})
    ORDER BY v."createdAt" DESC LIMIT 12`, []);
  return rows.map((row) => ({ ...item(row), place: row.place }));
}

/** The video of one place for this person, or null. */
export const placeVideo = async (userId: string, place: WelcomePlace): Promise<WelcomeVideoItem | null> => (await videosFor(userId, [place]))[0] ?? null;

// The cards between the posts: first the video about the Community, and after it the little flag.
export async function communityWelcomeVideos(userId: string): Promise<WelcomeVideoItem[]> {
  const found = await videosFor(userId, ["community", "flag"]);
  return [...found.filter((video) => video.place === "community"), ...found.filter((video) => video.place === "flag").slice(0, 1)];
}

// Never shows this video to this person again. False when the table is not there yet.
export async function hideWelcomeVideo(userId: string, videoId: string): Promise<boolean> {
  return ifReady(async () => {
    await prisma.$executeRaw`
      INSERT INTO "WelcomeVideoHide" ("userId", "videoId", "createdAt") SELECT ${userId}, "id", NOW() AT TIME ZONE 'UTC' FROM "WelcomeVideo" WHERE "id" = ${videoId}
      ON CONFLICT DO NOTHING`;
    return true;
  }, false);
}

// ---------- For the routes that play a video ----------

// A video this visitor may open, or null: on the first page everybody, in the other places only signed in people, and the admin always.
export async function openableWelcomeVideo(id: string, viewer: { signedIn: boolean; isAdmin: boolean }): Promise<Row | null> {
  const rows = await ifReady(() => prisma.$queryRaw<Row[]>`SELECT * FROM "WelcomeVideo" WHERE "id" = ${id.slice(0, 60)}`, []);
  const row = rows[0];
  if (!row) return null;
  if (viewer.isAdmin) return row;
  return row.shown && (row.place === "landing" || viewer.signedIn) ? row : null;
}

export const welcomePlayUrl = (path: string) => signedPlayUrl(path, videoToken());

export async function readWelcomeThumb(path: string): Promise<ReadableStream | null> {
  const token = videoToken();
  const file = token ? await get(path, { access: "private", token }) : null;
  return file?.statusCode === 200 ? file.stream : null;
}

// ---------- For the Admin room ----------

// All welcome videos, newest first. Null before the database push.
export const allWelcomeVideos = () => ifReady(() => prisma.$queryRaw<Row[]>`SELECT * FROM "WelcomeVideo" ORDER BY "createdAt" DESC LIMIT 100`, null);

// Checks an uploaded file like the teaching videos: it exists, it is in the right folder, and size and kind are fine.
export async function checkWelcomeUpload(adminId: string, path: string): Promise<number | null> {
  const token = videoToken();
  if (!token || !path.startsWith(welcomeFolder(adminId)) || path.includes("..")) return null;
  try {
    const file = await head(path, { token });
    return file.size > 0 && file.size <= TEACHING_VIDEO_MAX_BYTES && VIDEO_TYPES.includes(file.contentType.split(";")[0]) ? file.size : null;
  } catch {
    return null;
  }
}

// Saves the preview picture, a small JPEG. Null when the picture is not good.
export async function saveWelcomeThumb(adminId: string, dataUrl: string): Promise<string | null> {
  const token = videoToken();
  const base64 = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl)?.[1];
  if (!token || !base64) return null;
  const picture = Buffer.from(base64, "base64");
  if (picture.length > THUMB_MAX_BYTES || picture[0] !== 0xff || picture[1] !== 0xd8 || picture[2] !== 0xff) return null;
  const path = `${welcomeFolder(adminId)}${randomUUID()}.jpg`;
  await put(path, picture, { access: "private", token, addRandomSuffix: false, contentType: "image/jpeg" });
  return path;
}

export async function addWelcomeVideo(video: { titlePy: string; titleEn: string; place: WelcomePlace; path: string; thumbPath: string | null; captions: string | null; bytes: number; seconds: number }): Promise<void> {
  await prisma.$executeRaw`
    INSERT INTO "WelcomeVideo" ("id", "titlePy", "titleEn", "place", "path", "thumbPath", "captions", "bytes", "seconds", "shown", "createdAt")
    SELECT ${randomUUID()}, ${video.titlePy}, ${video.titleEn}, ${video.place}, ${video.path}, ${video.thumbPath}, ${video.captions}, ${video.bytes}, ${video.seconds}, FALSE, NOW() AT TIME ZONE 'UTC'
    WHERE NOT EXISTS (SELECT 1 FROM "WelcomeVideo" WHERE "path" = ${video.path})`;
}

// One video for each place: when one is switched on, the others of the same place go off. Nothing is deleted.
export async function showWelcomeVideo(id: string, shown: boolean): Promise<number> {
  const [, changed] = await prisma.$transaction([
    prisma.$executeRaw`UPDATE "WelcomeVideo" SET "shown" = FALSE WHERE ${shown} AND "id" <> ${id} AND "shown" AND "place" = (SELECT v."place" FROM "WelcomeVideo" v WHERE v."id" = ${id})`,
    prisma.$executeRaw`UPDATE "WelcomeVideo" SET "shown" = ${shown} WHERE "id" = ${id}`,
  ]);
  return changed;
}

export async function placeIsTaken(place: WelcomePlace): Promise<boolean> {
  const rows = await prisma.$queryRaw<Array<{ id: string }>>`SELECT "id" FROM "WelcomeVideo" WHERE "place" = ${place} LIMIT 1`;
  return rows.length > 0;
}

/** Switches off what a place shows now, because a new video takes its place. The old video stays in the list. */
export const clearPlace = (place: WelcomePlace) => prisma.$executeRaw`UPDATE "WelcomeVideo" SET "shown" = FALSE WHERE "place" = ${place} AND "shown"`;

// Removes a video from the app, and then its files.
export async function removeWelcomeVideo(id: string): Promise<string | null> {
  const [row] = await prisma.$queryRaw<Row[]>`DELETE FROM "WelcomeVideo" WHERE "id" = ${id} RETURNING *`;
  if (!row) return null;
  await removeFiles(row.thumbPath ? [row.path, row.thumbPath] : [row.path]);
  return row.titleEn;
}

async function removeFiles(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  try {
    await del(paths, { token: videoToken() });
  } catch (error) {
    console.error("[welcome videos] a file could not be removed:", error instanceof Error ? error.name : "unknown");
  }
}

// Files that were sent but never saved. They go away the next time a video is added, when they are older than an hour.
export async function removeUnsavedWelcomeFiles(adminId: string): Promise<void> {
  const token = videoToken();
  const rows = await allWelcomeVideos();
  if (!token || !rows) return;
  try {
    const { blobs } = await list({ prefix: welcomeFolder(adminId), token });
    const used = new Set(rows.flatMap((row) => [row.path, row.thumbPath]));
    await removeFiles(blobs.filter((blob) => !used.has(blob.pathname) && Date.now() - new Date(blob.uploadedAt).getTime() > 3_600_000).map((blob) => blob.pathname));
  } catch (error) {
    console.error("[welcome videos] could not look for old uploads:", error instanceof Error ? error.name : "unknown");
  }
}
