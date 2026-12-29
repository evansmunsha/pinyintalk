import "server-only";
import { del, head, list } from "@vercel/blob";
import { adminUserId, isMistakeReportAdmin } from "@/lib/admin";
import { teachingVideosPerDay } from "@/lib/app-settings";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { TEACHING_VIDEO_MAX_BYTES, TEACHING_VIDEOS_MOST } from "@/lib/teaching-video-rules";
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

// The videos everybody who is signed in may watch: not hidden, and the teacher is not suspended.
export async function visibleVideos(): Promise<Prisma.TeachingVideoWhereInput> {
  const adminId = await adminUserId();
  return {
    hidden: false,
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
export async function videosOf(teacherId: string, seesHidden: boolean): Promise<VideoCardRow[]> {
  if (!(await teachingVideosReady())) return [];
  return prisma.teachingVideo.findMany({ where: { teacherId, ...(seesHidden ? {} : await visibleVideos()) }, orderBy: { createdAt: "desc" }, take: TEACHING_VIDEOS_MOST, select: videoCardFields });
}

// A video this viewer may open, or null.
export async function openableVideo(id: string, viewerId: string) {
  if (!(await teachingVideosReady())) return null;
  const seesAll = await isMistakeReportAdmin(viewerId);
  return prisma.teachingVideo.findFirst({
    where: { id, ...(seesAll ? {} : { OR: [{ teacherId: viewerId }, await visibleVideos()] }) },
    select: { ...videoCardFields, description: true, path: true, teacherId: true },
  });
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

// Removes one video: first from the app, then the file.
export async function removeTeachingVideo(id: string): Promise<{ title: string; teacherId: string } | null> {
  const video = await prisma.teachingVideo.findUnique({ where: { id }, select: { title: true, teacherId: true, path: true } });
  // Two quick taps: only the first one finds something to delete.
  if (!video || !(await prisma.teachingVideo.deleteMany({ where: { id } })).count) return null;
  await removeFiles([video.path]);
  return video;
}

// Uploads that were never posted. They are removed the next time this teacher posts, when they are older than an hour.
export async function removeUnpostedFiles(userId: string): Promise<void> {
  const token = teachingVideoToken();
  if (!token) return;
  try {
    const { blobs } = await list({ prefix: teachingVideoFolder(userId), token });
    const posted = new Set((await prisma.teachingVideo.findMany({ where: { teacherId: userId }, select: { path: true } })).map((video) => video.path));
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
