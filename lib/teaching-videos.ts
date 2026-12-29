import "server-only";
import { randomUUID } from "node:crypto";
import { del, get, head, list, put } from "@vercel/blob";
import { adminUserId, isMistakeReportAdmin } from "@/lib/admin";
import { isSwitchOn, teachingVideosPerDay } from "@/lib/app-settings";
import { getBlockedIds } from "@/lib/community-access";
import { timeAgoLabel } from "@/lib/dates";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { clock, TEACHING_VIDEO_MAX_BYTES, TEACHING_VIDEOS_MOST, THUMB_MAX_BYTES, type VideoCardItem } from "@/lib/teaching-video-rules";
import { signedPlayUrl, VIDEO_TYPES } from "@/lib/video";
import type { Prisma } from "@/generated/prisma/client";

// Short teaching videos that learners watch. They have their own private store, so they never mix with the application videos.
// Setting: TEACHING_VIDEO_READ_WRITE_TOKEN. Until it is set, and before the database push, everything about them is hidden.
// Rules: only teachers the admin allowed, and the admin. The numbers are in lib/teaching-video-rules.ts.

const FOLDER = "teaching-videos/";
const DAY = 86_400_000;

export const teachingVideoToken = () => process.env.TEACHING_VIDEO_READ_WRITE_TOKEN?.trim() || undefined;
export const teachingVideoFolder = (userId: string) => `${FOLDER}${userId}/`;

// True when teaching videos can be used at all.
export async function teachingVideosReady(): Promise<boolean> {
  return Boolean(teachingVideoToken()) && (await ifReady(() => prisma.teachingVideo.count({ where: { id: "" } }), null)) !== null;
}

// May this person post teaching videos? This is the one place that decides it.
// Later a payment could also set "canPostVideos". Nothing else would need to change.
export async function mayPostVideos(userId: string): Promise<boolean> {
  if (!(await teachingVideosReady())) return false;
  if (await isMistakeReportAdmin(userId)) return true;
  const teacher = await prisma.user.findFirst({ where: { id: userId, role: "teacher", teacherPermission: { canPostVideos: true } }, select: { id: true } });
  return teacher !== null;
}

// Why a person cannot post one more video now, or null when they can.
export async function postingProblem(userId: string): Promise<string | null> {
  const [perDay, today, all] = await Promise.all([
    teachingVideosPerDay(),
    prisma.teachingVideo.count({ where: { teacherId: userId, createdAt: { gt: new Date(Date.now() - DAY) } } }),
    prisma.teachingVideo.count({ where: { teacherId: userId } }),
  ]);
  if (all >= TEACHING_VIDEOS_MOST) return `You have ${TEACHING_VIDEOS_MOST} videos. Delete one before you post a new one.`;
  if (today >= perDay) return `You can post ${perDay} ${perDay === 1 ? "video" : "videos"} a day. Please come back tomorrow.`;
  return null;
}

// The videos this person may watch: not hidden, the teacher is not suspended, and there is no block between the two.
// A teacher's profile is always public, so followers and other people see the same videos.
export async function visibleVideos(viewerId: string): Promise<Prisma.TeachingVideoWhereInput> {
  const [adminId, blocked] = await Promise.all([adminUserId(), getBlockedIds(viewerId)]);
  return {
    hidden: false,
    ...(blocked.length ? { teacherId: { notIn: blocked } } : {}),
    teacher: { AND: [{ OR: [{ accountState: null }, { accountState: { suspendedAt: null } }] }, { OR: [{ role: "teacher" }, ...(adminId ? [{ id: adminId }] : [])] }] },
  };
}

export const videoCardFields = {
  id: true, title: true, seconds: true, createdAt: true, hidden: true,
  teacher: { select: { id: true, name: true, profileImageUrl: true, role: true, nativeSpeaker: true } },
  _count: { select: { likes: true } },
} satisfies Prisma.TeachingVideoSelect;
export type VideoCardRow = Prisma.TeachingVideoGetPayload<{ select: typeof videoCardFields }>;

// The videos of one teacher, newest first. The teacher and the admin also see hidden ones.
export async function videosOf(teacherId: string, viewerId: string, seesHidden: boolean): Promise<VideoCardRow[]> {
  if (!(await teachingVideosReady())) return [];
  return prisma.teachingVideo.findMany({ where: { AND: [{ teacherId }, seesHidden ? {} : await visibleVideos(viewerId)] }, orderBy: { createdAt: "desc" }, take: TEACHING_VIDEOS_MOST, select: videoCardFields });
}

// A video this viewer may open, or null.
export async function openableVideo(id: string, viewerId: string) {
  if (!(await teachingVideosReady())) return null;
  const seesAll = await isMistakeReportAdmin(viewerId);
  return prisma.teachingVideo.findFirst({
    where: { id, ...(seesAll ? {} : { OR: [{ teacherId: viewerId }, await visibleVideos(viewerId)] }) },
    select: { ...videoCardFields, description: true, path: true, teacherId: true },
  });
}

// ---------- Community switch and thumbnails ----------
// They are in their own table "TeachingVideoExtra". Before the database push the table is missing:
// then every switch counts as on, there is no chosen thumbnail, and videos show on the profile only.

export type VideoExtra = { inCommunity: boolean; hiddenFromCommunity: boolean; thumbPath: string | null };
export const NO_EXTRA: VideoExtra = { inCommunity: true, hiddenFromCommunity: false, thumbPath: null };

// The extras of these videos. Null before the database push.
export async function videoExtras(ids: string[]): Promise<Map<string, VideoExtra> | null> {
  const rows = await ifReady(() => prisma.teachingVideoExtra.findMany({ where: { videoId: { in: ids } } }), null);
  return rows && new Map(rows.map(({ videoId, ...extra }) => [videoId, extra]));
}

// Saves a part of the extras. False when the table is not there yet.
export async function saveVideoExtra(videoId: string, change: Partial<VideoExtra>): Promise<boolean> {
  return ifReady(async () => {
    await prisma.teachingVideoExtra.upsert({ where: { videoId }, create: { videoId, ...change }, update: change, select: { videoId: true } });
    return true;
  }, false);
}

// The address of the chosen thumbnail. The end changes with each new picture, so a phone never shows an old one.
const thumbUrl = (videoId: string, path: string | null | undefined) => (path ? `/api/teaching-video/${videoId}/thumb?v=${path.slice(-16, -4)}` : null);

// Makes the cards for a list of videos.
export async function videoCards(videos: VideoCardRow[], withTeacher = false): Promise<VideoCardItem[]> {
  if (videos.length === 0) return [];
  const [extras, play] = await Promise.all([videoExtras(videos.map((video) => video.id)), isSwitchOn("videoPreviews")]);
  return videos.map((video) => ({
    id: video.id, title: video.title, length: clock(video.seconds), time: timeAgoLabel(video.createdAt), likes: video._count.likes, hidden: video.hidden,
    teacher: withTeacher ? video.teacher.name : undefined,
    thumb: thumbUrl(video.id, extras?.get(video.id)?.thumbPath),
    play,
  }));
}

// The newest videos for the Community feed. The teacher can keep a video out of it, and so can the admin.
// Before the database push it gives none.
export async function communityVideos(viewerId: string, take: number): Promise<VideoCardRow[]> {
  if (!(await teachingVideosReady())) return [];
  const visible = await visibleVideos(viewerId);
  return ifReady(() => prisma.teachingVideo.findMany({
    where: { AND: [visible, { OR: [{ extra: { is: null } }, { extra: { is: { inCommunity: true, hiddenFromCommunity: false } } }] }] },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }], take, select: videoCardFields,
  }), []);
}

// Saves a thumbnail next to the videos of this person, in the same private store. It must be a small JPEG picture.
// It gives the place of the file, or null when the picture is not good.
export async function saveThumbnail(userId: string, dataUrl: string): Promise<string | null> {
  const token = teachingVideoToken();
  const base64 = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl)?.[1];
  if (!token || !base64) return null;
  const picture = Buffer.from(base64, "base64");
  if (picture.length > THUMB_MAX_BYTES || picture[0] !== 0xff || picture[1] !== 0xd8 || picture[2] !== 0xff) return null;
  const path = `${teachingVideoFolder(userId)}${randomUUID()}.jpg`;
  await put(path, picture, { access: "private", token, addRandomSuffix: false, contentType: "image/jpeg", cacheControlMaxAge: 31_536_000 });
  return path;
}

// Reads a thumbnail file from the private store.
export async function readThumbnail(path: string): Promise<ReadableStream | null> {
  const token = teachingVideoToken();
  const file = token ? await get(path, { access: "private", token }) : null;
  return file?.statusCode === 200 ? file.stream : null;
}

// Changes the thumbnail and removes the old file.
export async function changeThumbnail(videoId: string, teacherId: string, dataUrl: string): Promise<"saved" | "bad" | "not-ready"> {
  const extras = await videoExtras([videoId]);
  if (!extras) return "not-ready";
  const path = await saveThumbnail(teacherId, dataUrl);
  if (!path) return "bad";
  await saveVideoExtra(videoId, { thumbPath: path });
  const old = extras.get(videoId)?.thumbPath;
  if (old) await removeFiles([old]);
  return "saved";
}

export const teachingVideoUrl = (path: string) => signedPlayUrl(path, teachingVideoToken());

// Checks an uploaded file: it exists, it is in this person's own folder, and it is not too big. It gives the size, or null.
export async function checkUpload(userId: string, path: string): Promise<number | null> {
  const token = teachingVideoToken();
  if (!token || !path.startsWith(teachingVideoFolder(userId)) || path.includes("..")) return null;
  try {
    const file = await head(path, { token });
    return file.size > 0 && file.size <= TEACHING_VIDEO_MAX_BYTES && VIDEO_TYPES.includes(file.contentType.split(";")[0]) ? file.size : null;
  } catch {
    return null;
  }
}

// Removes files. A problem is only logged, because the video is already gone from the app.
async function removeFiles(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  try {
    await del(paths, { token: teachingVideoToken() });
  } catch (error) {
    console.error("[teaching videos] a file could not be removed:", error);
  }
}

// Removes one video: first from the app, then the video file and its thumbnail.
export async function removeTeachingVideo(id: string): Promise<{ title: string; teacherId: string } | null> {
  const video = await prisma.teachingVideo.findUnique({ where: { id }, select: { title: true, teacherId: true, path: true } });
  const thumb = (await videoExtras([id]))?.get(id)?.thumbPath;
  // Two quick taps: only the first one finds something to delete.
  if (!video || !(await prisma.teachingVideo.deleteMany({ where: { id } })).count) return null;
  await removeFiles(thumb ? [video.path, thumb] : [video.path]);
  return video;
}

// Uploads that were never posted. They are removed the next time this teacher posts, when they are older than an hour.
export async function removeUnpostedFiles(userId: string): Promise<void> {
  const token = teachingVideoToken();
  if (!token) return;
  try {
    const { blobs } = await list({ prefix: teachingVideoFolder(userId), token });
    const posted = new Set((await prisma.teachingVideo.findMany({ where: { teacherId: userId }, select: { path: true } })).map((video) => video.path));
    // The chosen thumbnails are in use too.
    const extras = await ifReady(() => prisma.teachingVideoExtra.findMany({ where: { video: { teacherId: userId }, thumbPath: { not: null } }, select: { thumbPath: true } }), []);
    for (const extra of extras) if (extra.thumbPath) posted.add(extra.thumbPath);
    await removeFiles(blobs.filter((blob) => !posted.has(blob.pathname) && Date.now() - new Date(blob.uploadedAt).getTime() > 3_600_000).map((blob) => blob.pathname));
  } catch (error) {
    console.error("[teaching videos] could not look for old uploads:", error);
  }
}

// Everything of one person: when they stop being a teacher, or delete the account.
export async function removeAllTeachingVideos(userId: string): Promise<void> {
  await ifReady(() => prisma.teachingVideo.deleteMany({ where: { teacherId: userId } }), null);
  await ifReady(() => prisma.teacherPermission.deleteMany({ where: { userId } }), null);
  const token = teachingVideoToken();
  if (!token) return;
  const { blobs } = await list({ prefix: teachingVideoFolder(userId), token });
  await removeFiles(blobs.map((blob) => blob.pathname));
}
