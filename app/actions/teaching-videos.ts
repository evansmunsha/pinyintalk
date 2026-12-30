"use server";

// Server actions for teaching videos: post, delete, like, report and comment. The admin actions are at the end.
import { after } from "next/server";
import { z } from "zod";
import { isMistakeReportAdmin } from "@/lib/admin";
import { logAdmin } from "@/lib/admin-log";
import { BLOCK_ERROR, hasBlockBetweenUsers } from "@/lib/community-access";
import { communityProblem } from "@/lib/community-gate";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { textProblem } from "@/lib/link-permission";
import { ifReady, isMissingTable, NOT_READY } from "@/lib/new-tables";
import { notify } from "@/lib/notify";
import { tellAboutLike, tellAboutNewVideo, tellAboutVideoComment } from "@/lib/post-notices";
import prisma from "@/lib/prisma";
import { canReplyToPost } from "@/lib/reply-permission";
import { repliesProblem } from "@/lib/reply-limit";
import { isSwitchOn } from "@/lib/app-settings";
import { requireUserId } from "@/lib/session";
import { COMMENT_MAX, DESCRIPTION_MAX, TEACHING_VIDEO_SECONDS, TITLE_MAX } from "@/lib/teaching-video-rules";
import { changeThumbnail, checkUpload, mayPostVideos, openableVideo, postingProblem, removeTeachingVideo, removeUnpostedFiles, saveVideoExtra } from "@/lib/teaching-videos";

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
  /** Also show the video in the Community. */
  inCommunity: z.boolean(),
  /** The chosen picture as a small JPEG, or null. */
  thumb: z.string().max(200_000).nullable(),
});

// Posts a video that is already uploaded. Followers hear about it.
export async function postTeachingVideoAction(input: unknown): Promise<Result> {
  const userId = await requireUserId();
  const parsed = videoSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const { path, title, description, seconds, inCommunity, thumb } = parsed.data;
  return safely(async () => {
    // Permission check: only the admin and teachers the admin allowed.
    if (!(await mayPostVideos(userId))) return "Only teachers the admin allowed can post videos.";
    const problem = (await communityProblem(userId)) ?? (await postingProblem(userId)) ?? (await textProblem(userId, [title, description]));
    if (problem) return problem;
    const bytes = await checkUpload(userId, path);
    if (bytes === null) return "The video could not be found. Please send it again.";
    // "path" is unique, so two quick taps make one video.
    const made = await prisma.teachingVideo.createManyAndReturn({ data: [{ teacherId: userId, title, description, path, bytes, seconds }], skipDuplicates: true, select: { id: true } });
    if (!made[0]) return;
    // The video is already safe. Before the database push these two are left out: the switch then counts as on.
    try {
      if (!inCommunity) await saveVideoExtra(made[0].id, { inCommunity });
      if (thumb) await changeThumbnail(made[0].id, userId, thumb);
    } catch (error) {
      console.error("[teaching videos] the picture or the switch could not be saved:", error);
    }
    after(async () => { await tellAboutNewVideo(made[0].id); await removeUnpostedFiles(userId); });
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
      await notify({ userId: removed.teacherId, type: "admin_message", message: `The admin deleted your video “${removed.title}”.`, link: "/me/settings/teaching/videos" });
      await logAdmin("Teacher video deleted", removed.title);
    }
  });
}

// Changes something small on a video: the Community switch or the thumbnail. Only the teacher who posted it.
async function changeOwn(videoId: string, change: (id: string, userId: string) => Promise<string | void>): Promise<Result> {
  const userId = await requireUserId();
  return safely(async () => {
    const video = await prisma.teachingVideo.findFirst({ where: { id: idSchema.parse(videoId), teacherId: userId }, select: { id: true } });
    return video ? change(video.id, userId) : GONE;
  });
}

// "Also show this video in Community", on or off.
export async function setVideoInCommunityAction(videoId: string, on: boolean): Promise<Result> {
  return changeOwn(videoId, async (id) => { if (!(await saveVideoExtra(id, { inCommunity: on === true }))) return NOT_READY; });
}

// Changes the picture of a video.
export async function setThumbnailAction(videoId: string, picture: string): Promise<Result> {
  return changeOwn(videoId, async (id, userId) => {
    if (!(await rateLimitTake(`thumbnail:${userId}`, 30, DAY)).allowed) return "You changed many pictures today. Please come back tomorrow.";
    const result = await changeThumbnail(id, userId, z.string().max(200_000).parse(picture));
    if (result !== "saved") return result === "bad" ? "This picture cannot be used. Please choose another one." : NOT_READY;
  });
}

const likerOf = async (id: string) => ({ id, name: (await prisma.user.findUniqueOrThrow({ where: { id }, select: { name: true } })).name });

// Likes a video, or takes the like away.
export async function setVideoLikeAction(videoId: string, like: boolean): Promise<Result> {
  const userId = await requireUserId();
  return safely(async () => {
    const video = await openableVideo(idSchema.parse(videoId), userId);
    if (!video) return GONE;
    if (video.teacherId === userId) return "You cannot like your own video.";
    const item = { kind: "video", id: video.id, ownerId: video.teacherId, link: `/community/videos/${video.id}` } as const;
    if (like !== true) {
      const gone = await prisma.teachingVideoLike.deleteMany({ where: { videoId: video.id, userId } });
      if (gone.count) await tellAboutLike(item, await likerOf(userId), false);
      return;
    }
    const gate = await communityProblem(userId);
    if (gate) return gate;
    // Permission check: a block in either direction stops likes.
    if (await hasBlockBetweenUsers(userId, video.teacherId)) return BLOCK_ERROR;
    if (!(await rateLimitTake(`like:${userId}`, 200, DAY)).allowed) return "You liked many things today. Please come back tomorrow.";
    const made = await prisma.teachingVideoLike.createMany({ data: [{ videoId: video.id, userId }], skipDuplicates: true });
    if (made.count) await tellAboutLike(item, await likerOf(userId), true);
  });
}

// Reports a video to the admin. One report for each person and video.
export async function reportVideoAction(videoId: string, note: string): Promise<Result> {
  const userId = await requireUserId();
  return safely(async () => {
    const gate = await communityProblem(userId);
    if (gate) return gate;
    const words = z.string().trim().min(3, "Please write what is wrong.").max(500).safeParse(note);
    if (!words.success) return words.error.issues[0]?.message ?? "Please write what is wrong.";
    const video = await openableVideo(idSchema.parse(videoId), userId);
    if (!video) return GONE;
    if (!(await rateLimitTake(`video-report:${userId}`, 10, DAY)).allowed) return "You sent many reports today. Please come back tomorrow.";
    const report = { note: words.data, status: "open", createdAt: new Date() };
    await prisma.teachingVideoReport.upsert({ where: { videoId_reporterId: { videoId: video.id, reporterId: userId } }, create: { videoId: video.id, reporterId: userId, ...report }, update: report, select: { id: true } });
  });
}

// ---------- Comments ----------

// Writes a comment under a video, or an answer to a comment. The same rules as replies in the Community:
// the admin's switch "learners can reply", blocks, links, the confirmed email, and 30 a day together with the replies.
export async function addVideoCommentAction(videoId: string, text: string, parentId: string | null): Promise<Result> {
  const userId = await requireUserId();
  return safely(async () => {
    const gate = await communityProblem(userId);
    if (gate) return gate;
    const words = z.string().trim().min(2, "Please write a few words.").max(COMMENT_MAX, "This text is too long.").refine((value) => !/[\u3400-\u9fff]/.test(value), "Please use pinyin or English, not Chinese characters.").safeParse(text);
    if (!words.success) return words.error.issues[0]?.message ?? "Please write a few words.";
    const [video, author] = await Promise.all([
      openableVideo(idSchema.parse(videoId), userId),
      prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true, role: true } }),
    ]);
    if (!video) return GONE;
    if (!canReplyToPost({ role: author.role, isOwner: video.teacherId === userId, learnersCanReply: await isSwitchOn("learnersCanReply") })) return "Only teachers can write here now.";
    if (await hasBlockBetweenUsers(userId, video.teacherId)) return BLOCK_ERROR;
    const answered = parentId ? await prisma.teachingVideoComment.findFirst({ where: { id: idSchema.parse(parentId), videoId: video.id }, select: { id: true, parentId: true, authorId: true, author: { select: { name: true } } } }) : null;
    if (parentId && !answered) return "This comment is no longer here.";
    if (answered && answered.authorId !== userId && (await hasBlockBetweenUsers(userId, answered.authorId))) return BLOCK_ERROR;
    const problem = (await textProblem(userId, [words.data])) ?? (await repliesProblem(userId));
    if (problem) return problem;
    // Answers are one step deep: an answer to an answer sits under the same first comment.
    const save = (replyToId?: string) => prisma.teachingVideoComment.create({ data: { videoId: video.id, authorId: userId, text: words.data, parentId: answered ? answered.parentId ?? answered.id : null, replyToId }, select: { id: true } });
    // It keeps the id of the answered message for the quote. Before the database push it is saved without it.
    const saved = answered?.parentId ? await ifReady(() => save(answered.id), null) : null;
    if (!saved) await save();
    await tellAboutVideoComment({ videoId: video.id, title: video.title, teacherId: video.teacherId, writer: { id: userId, name: author.name }, answered: answered ? { id: answered.authorId, name: answered.author.name } : null });
  });
}

// Deletes a comment and its answers: the writer, the teacher of the video, or the admin.
export async function deleteVideoCommentAction(commentId: string): Promise<Result> {
  const userId = await requireUserId();
  return safely(async () => {
    const isAdmin = await isMistakeReportAdmin(userId);
    const { count } = await prisma.teachingVideoComment.deleteMany({ where: { id: idSchema.parse(commentId), ...(isAdmin ? {} : { OR: [{ authorId: userId }, { video: { teacherId: userId } }] }) } });
    if (!count) return "This comment is no longer here.";
    if (isAdmin) await logAdmin("Video comment deleted", commentId);
  });
}

// Finds a comment on a video this person may open.
async function openableComment(commentId: string, userId: string) {
  const comment = await prisma.teachingVideoComment.findUnique({ where: { id: idSchema.parse(commentId) }, select: { id: true, videoId: true, authorId: true } });
  return comment && (await openableVideo(comment.videoId, userId)) ? comment : null;
}

// Likes a comment, or takes the like away. Other people see only the number. The writer gets a line in the bell.
export async function setCommentLikeAction(commentId: string, like: boolean): Promise<Result> {
  const userId = await requireUserId();
  return safely(async () => {
    const comment = await openableComment(commentId, userId);
    if (!comment) return "This comment is no longer here.";
    if (comment.authorId === userId) return "You cannot like your own comment.";
    const item = { kind: "comment", id: comment.id, ownerId: comment.authorId, link: `/community/videos/${comment.videoId}#comments` } as const;
    if (like !== true) {
      const gone = await prisma.teachingVideoCommentLike.deleteMany({ where: { commentId: comment.id, userId } });
      if (gone.count) await tellAboutLike(item, await likerOf(userId), false);
      return;
    }
    const gate = await communityProblem(userId);
    if (gate) return gate;
    if (await hasBlockBetweenUsers(userId, comment.authorId)) return BLOCK_ERROR;
    if (!(await rateLimitTake(`like:${userId}`, 200, DAY)).allowed) return "You liked many things today. Please come back tomorrow.";
    const made = await prisma.teachingVideoCommentLike.createMany({ data: [{ commentId: comment.id, userId }], skipDuplicates: true });
    if (made.count) await tellAboutLike(item, await likerOf(userId), true);
  });
}

// Reports a comment to the admin. One report for each person and comment.
export async function reportVideoCommentAction(commentId: string, note: string): Promise<Result> {
  const userId = await requireUserId();
  return safely(async () => {
    const gate = await communityProblem(userId);
    if (gate) return gate;
    const words = z.string().trim().min(3, "Please write what is wrong.").max(500).safeParse(note);
    if (!words.success) return words.error.issues[0]?.message ?? "Please write what is wrong.";
    const comment = await openableComment(commentId, userId);
    if (!comment) return "This comment is no longer here.";
    if (!(await rateLimitTake(`video-report:${userId}`, 10, DAY)).allowed) return "You sent many reports today. Please come back tomorrow.";
    const report = { note: words.data, status: "open", createdAt: new Date() };
    await prisma.teachingVideoCommentReport.upsert({ where: { commentId_reporterId: { commentId: comment.id, reporterId: userId } }, create: { commentId: comment.id, reporterId: userId, ...report }, update: report, select: { id: true } });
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

// Takes a video out of the Community feed, or puts it back. It stays on the teacher's profile.
export async function hideFromCommunityAction(videoId: string, hidden: boolean): Promise<Result> {
  return asAdmin(async () => {
    const video = await prisma.teachingVideo.findUnique({ where: { id: idSchema.parse(videoId) }, select: { id: true, title: true } });
    if (!video) return GONE;
    if (!(await saveVideoExtra(video.id, { hiddenFromCommunity: hidden === true }))) return NOT_READY;
    await logAdmin(hidden ? "Teacher video taken out of Community" : "Teacher video back in Community", video.title);
  });
}

// Closes the reports about one comment. The comment stays.
export async function closeCommentReportsAction(commentId: string): Promise<Result> {
  return asAdmin(async () => {
    await prisma.teachingVideoCommentReport.updateMany({ where: { commentId: idSchema.parse(commentId), status: "open" }, data: { status: "closed" } });
    await logAdmin("Comment reports closed", commentId);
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
