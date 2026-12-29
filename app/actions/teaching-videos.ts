"use server";

// Server actions for teaching videos: post, delete, like and report. The admin actions are at the end.
import { after } from "next/server";
import { z } from "zod";
import { isMistakeReportAdmin } from "@/lib/admin";
import { logAdmin } from "@/lib/admin-log";
import { BLOCK_ERROR, hasBlockBetweenUsers } from "@/lib/community-access";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { textProblem } from "@/lib/link-permission";
import { isMissingTable, NOT_READY } from "@/lib/new-tables";
import { notify } from "@/lib/notify";
import { tellAboutNewVideo, tellAboutVideoLike } from "@/lib/post-notices";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { DESCRIPTION_MAX, TEACHING_VIDEO_SECONDS, TITLE_MAX } from "@/lib/teaching-video-rules";
import { checkUpload, mayPostVideos, openableVideo, postingProblem, removeTeachingVideo, removeUnpostedFiles } from "@/lib/teaching-videos";

type Result = { ok: true } | { ok: false; error: string };
const DAY = 86_400_000;
const idSchema = z.string().min(1).max(60);
const GONE = "This video is no longer here.";

// Runs a step and turns a surprise into a friendly message.
async function safely(step: () => Promise<string | void>): Promise<Result> {
  try {
    const problem = await step();
    return problem ? { ok: false, error: problem } : { ok: true };
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[teaching videos]", error);
    return { ok: false, error: "This could not be saved. Please try again." };
  }
}

const videoSchema = z.object({
  title: z.string().trim().min(3, "Please write a short title.").max(TITLE_MAX),
  description: z.string().trim().max(DESCRIPTION_MAX),
  path: z.string().min(1, "Please add your video first.").max(200),
  seconds: z.number().int().min(1).max(TEACHING_VIDEO_SECONDS + 2),
});

// Posts a video that is already uploaded. Followers hear about it.
export async function postTeachingVideoAction(input: unknown): Promise<Result> {
  const userId = await requireUserId();
  const parsed = videoSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const { path, title, description, seconds } = parsed.data;
  return safely(async () => {
    // Permission check: only the admin and teachers the admin allowed.
    if (!(await mayPostVideos(userId))) return "Only teachers the admin allowed can post videos.";
    const problem = (await postingProblem(userId)) ?? (await textProblem(userId, [title, description]));
    if (problem) return problem;
    const bytes = await checkUpload(userId, path);
    if (bytes === null) return "The video could not be found. Please send it again.";
    // "path" is unique, so two quick taps make one video.
    const made = await prisma.teachingVideo.createManyAndReturn({ data: [{ teacherId: userId, title, description, path, bytes, seconds }], skipDuplicates: true, select: { id: true } });
    if (made[0]) after(async () => { await tellAboutNewVideo(made[0].id); await removeUnpostedFiles(userId); });
  });
}

// Deletes a video and its file. Only the teacher who posted it, or the admin.
export async function deleteTeachingVideoAction(videoId: string): Promise<Result> {
  const userId = await requireUserId();
  return safely(async () => {
    const isAdmin = await isMistakeReportAdmin(userId);
    const video = await prisma.teachingVideo.findFirst({ where: { id: idSchema.parse(videoId), ...(isAdmin ? {} : { teacherId: userId }) }, select: { id: true } });
    const removed = video && (await removeTeachingVideo(video.id));
    if (!removed) return GONE;
    if (isAdmin && removed.teacherId !== userId) {
      await notify({ userId: removed.teacherId, type: "admin_message", message: `The admin deleted your video “${removed.title}”.`, link: "/legal/community-rules" });
      await logAdmin("Teacher video deleted", removed.title);
    }
  });
}

// Likes a video, or takes the like away.
export async function setVideoLikeAction(videoId: string, like: boolean): Promise<Result> {
  const userId = await requireUserId();
  return safely(async () => {
    const video = await openableVideo(idSchema.parse(videoId), userId);
    if (!video) return GONE;
    if (video.teacherId === userId) return "You cannot like your own video.";
    if (like !== true) {
      await prisma.teachingVideoLike.deleteMany({ where: { videoId: video.id, userId } });
      return tellAboutVideoLike(video, false);
    }
    // Permission check: a block in either direction stops likes.
    if (await hasBlockBetweenUsers(userId, video.teacherId)) return BLOCK_ERROR;
    if (!(await rateLimitTake(`like:${userId}`, 200, DAY)).allowed) return "You liked many things today. Please come back tomorrow.";
    const made = await prisma.teachingVideoLike.createMany({ data: [{ videoId: video.id, userId }], skipDuplicates: true });
    if (made.count) await tellAboutVideoLike(video, true);
  });
}

// Reports a video to the admin. One report for each person and video.
export async function reportVideoAction(videoId: string, note: string): Promise<Result> {
  const userId = await requireUserId();
  return safely(async () => {
    const words = z.string().trim().min(3, "Please write what is wrong.").max(500).safeParse(note);
    if (!words.success) return words.error.issues[0]?.message ?? "Please write what is wrong.";
    const video = await openableVideo(idSchema.parse(videoId), userId);
    if (!video) return GONE;
    if (!(await rateLimitTake(`video-report:${userId}`, 10, DAY)).allowed) return "You sent many reports today. Please come back tomorrow.";
    const report = { note: words.data, status: "open", createdAt: new Date() };
    await prisma.teachingVideoReport.upsert({ where: { videoId_reporterId: { videoId: video.id, reporterId: userId } }, create: { videoId: video.id, reporterId: userId, ...report }, update: report, select: { id: true } });
  });
}

// ---------- Only the admin ----------

async function asAdmin(step: () => Promise<string | void>): Promise<Result> {
  // Permission check: only the admin.
  if (!(await isMistakeReportAdmin(await requireUserId()))) return { ok: false, error: "Only the admin can do this." };
  return safely(step);
}

// Hides a video from learners, or shows it again. The teacher still sees it with a note.
export async function hideVideoAction(videoId: string, hidden: boolean): Promise<Result> {
  return asAdmin(async () => {
    const video = await prisma.teachingVideo.findUnique({ where: { id: idSchema.parse(videoId) }, select: { id: true, title: true, teacherId: true } });
    if (!video) return GONE;
    await prisma.teachingVideo.update({ where: { id: video.id }, data: { hidden: hidden === true }, select: { id: true } });
    await notify({ userId: video.teacherId, type: "admin_message", message: hidden ? `The admin hid your video “${video.title}”. Learners cannot see it now.` : `Learners can see your video “${video.title}” again.`, link: `/community/videos/${video.id}` });
    await logAdmin(hidden ? "Teacher video hidden" : "Teacher video shown again", video.title);
  });
}

// Closes the reports about a video. The video stays as it is.
export async function closeVideoReportsAction(videoId: string): Promise<Result> {
  return asAdmin(async () => {
    await prisma.teachingVideoReport.updateMany({ where: { videoId: idSchema.parse(videoId), status: "open" }, data: { status: "closed" } });
    await logAdmin("Video reports closed", videoId);
  });
}

// "Can post videos" for one teacher. Off for everybody until the admin switches it on.
export async function setVideoPermissionAction(teacherId: string, on: boolean): Promise<Result> {
  return asAdmin(async () => {
    const teacher = await prisma.user.findFirst({ where: { id: idSchema.parse(teacherId), role: "teacher" }, select: { id: true, name: true } });
    if (!teacher) return "This person is not a teacher.";
    const canPostVideos = on === true;
    await prisma.teacherPermission.upsert({ where: { userId: teacher.id }, create: { userId: teacher.id, canPostVideos }, update: { canPostVideos }, select: { userId: true } });
    if (canPostVideos) await notify({ userId: teacher.id, type: "admin_message", message: "You can post teaching videos now.", link: "/me/settings/teaching/videos" });
    await logAdmin(canPostVideos ? "Videos allowed" : "Videos not allowed any more", teacher.name);
  });
}

// How many videos a teacher can post in a day: 1, 2 or 3.
export async function setVideosPerDayAction(count: number): Promise<Result> {
  return asAdmin(async () => {
    if (![1, 2, 3].includes(count)) return "Please choose 1, 2 or 3.";
    await prisma.appSetting.upsert({ where: { key: "teachingVideosPerDay" }, create: { key: "teachingVideosPerDay", value: String(count) }, update: { value: String(count) } });
    await logAdmin("Teacher videos a day", String(count));
  });
}
