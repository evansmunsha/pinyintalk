"use server";

// Server actions for the admin room. Every action checks again that the person is the admin,
// because an action can be called without opening the page.
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { isMistakeReportAdmin } from "@/lib/admin";
import { logAdmin } from "@/lib/admin-log";
import { SWITCHES, type SwitchKey } from "@/lib/app-settings";
import { acceptRequests } from "@/lib/follow";
import { FOUNDER_PHOTO_TAG } from "@/lib/founder-photo";
import { KIND_WORDS_MAX, KIND_WORDS_TAG } from "@/lib/kind-words";
import { labelKey } from "@/lib/label-key";
import { LABELS_TAG } from "@/lib/label-overrides";
import labelList from "@/lib/data/label-list.json";
import { ifReady, isMissingTable, NOT_READY } from "@/lib/new-tables";
import { notify } from "@/lib/notify";
import { postPage } from "@/lib/post-notices";
import { removePictures } from "@/lib/picture-upload";
import { pictureOfPost } from "@/lib/post-extra";
import prisma from "@/lib/prisma";
import { warningKey } from "@/lib/warnings";
import { requireUserId } from "@/lib/session";
import { deleteAudio } from "@/lib/storage";
import { removeAllTeachingVideos } from "@/lib/teaching-videos";
import { deleteVideoFile, isVideoPath, videoToken } from "@/lib/video";

type Result = { ok: true } | { ok: false; error: string };
const id = z.string().min(1).max(60);
const noHanzi = (text: string) => !/[㐀-鿿]/.test(text);
const words = (max: number) => z.string().trim().min(1, "Please fill in every field.").max(max, "This text is too long.").refine(noHanzi, "Please use pinyin, not Chinese characters.");

// Permission check, input check and error handling shared by all actions below.
async function asAdmin<T>(schema: z.ZodType<T>, input: unknown, work: (data: T, adminId: string) => Promise<string | void>): Promise<Result> {
  const adminId = await requireUserId();
  if (!(await isMistakeReportAdmin(adminId))) return { ok: false, error: "You are not allowed to do that." };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." };
  try {
    const problem = await work(parsed.data, adminId);
    if (problem) return { ok: false, error: problem };
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[admin] action failed:", error);
    return { ok: false, error: "This could not be saved. Please try again." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

// ---------- Labels ----------

const originalLabel = (key: string) => labelList.find((label) => labelKey(label.py, label.en) === key);

// Saves new words for a label and remembers the old ones.
async function changeLabel(key: string, next: { py: string; en: string }) {
  const original = originalLabel(key);
  if (!original) return "This text is made by the code and cannot be changed here.";
  const old = (await prisma.labelOverride.findUnique({ where: { key }, select: { py: true, en: true } })) ?? original;
  if (old.py === next.py && old.en === next.en) return "Nothing was changed.";
  const isOriginal = next.py === original.py && next.en === original.en;
  await prisma.$transaction([
    prisma.labelChange.create({ data: { key, oldPy: old.py, oldEn: old.en, newPy: next.py, newEn: next.en } }),
    isOriginal
      ? prisma.labelOverride.deleteMany({ where: { key } })
      : prisma.labelOverride.upsert({ where: { key }, create: { key, ...next }, update: next }),
  ]);
  updateTag(LABELS_TAG);
  await logAdmin("Label changed", `${old.py} / ${old.en} → ${next.py} / ${next.en}`);
}

export async function saveLabelAction(input: unknown): Promise<Result> {
  return asAdmin(z.object({ key: z.string().min(1).max(80), py: words(500), en: words(1000) }), input, ({ key, py, en }) => changeLabel(key, { py, en }));
}

// Puts back the words from before one saved change.
export async function undoLabelAction(changeId: string): Promise<Result> {
  return asAdmin(id, changeId, async (change) => {
    const row = await prisma.labelChange.findUnique({ where: { id: change }, select: { key: true, oldPy: true, oldEn: true } });
    return row ? changeLabel(row.key, { py: row.oldPy, en: row.oldEn }) : "This change could not be found.";
  });
}

// ---------- Reported posts ----------

// Remove the post, warn its owner, or close the report. Closing one report closes all reports on that post.
export async function moderatePostAction(input: unknown): Promise<Result> {
  return asAdmin(z.object({ reportId: id, action: z.enum(["remove", "warn", "dismiss"]), message: z.string().trim().max(500) }), input, async ({ reportId, action, message }) => {
    const report = await prisma.communityContentReport.findUnique({
      where: { id: reportId },
      select: {
        questionId: true, responseId: true,
        question: { select: { userId: true, text: true, voiceNoteUrl: true, responses: { select: { voiceNoteUrl: true } } } },
        response: { select: { teacherId: true, questionId: true, text: true, voiceNoteUrl: true } },
      },
    });
    const post = report?.question ?? report?.response;
    if (!report || !post) return "This post is already gone.";
    if (action === "warn" && message.length < 3) return "Please write what the person should change.";

    const samePost = report.questionId ? { questionId: report.questionId } : { responseId: report.responseId };
    const ownerId = report.question?.userId ?? report.response?.teacherId;
    const shortText = post.text.slice(0, 80);
    if (action === "remove") {
      if (report.questionId) {
        const picture = await pictureOfPost(report.questionId);
        await prisma.communityQuestion.delete({ where: { id: report.questionId }, select: { id: true } });
        await removePictures([picture]);
      }
      else if (report.responseId) await prisma.teacherResponse.delete({ where: { id: report.responseId }, select: { id: true } });
      const audio = [post.voiceNoteUrl, ...(report.question?.responses.map((reply) => reply.voiceNoteUrl) ?? [])];
      const removed = await Promise.allSettled(audio.map(deleteAudio));
      if (removed.some((result) => result.status === "rejected")) console.error("[admin] post removed, but some audio could not be removed.");
    } else {
      await prisma.communityContentReport.updateMany({ where: { ...samePost, status: "open" }, data: { status: action === "warn" ? "fixed" : "rejected" } });
    }
    if (ownerId && action !== "dismiss") {
      const start = action === "remove" ? `Your post was removed: "${shortText}".` : `A warning about your post "${shortText}".`;
      // A warning opens the post itself. A removed post is gone, so that message opens Community.
      const warnedPost = report.questionId ?? report.response?.questionId;
      await notify({ userId: ownerId, type: "admin_message", key: warningKey(), message: `${start} ${message}`.trim(), link: action === "warn" && warnedPost ? postPage(warnedPost) : "/community" });
    }
    await logAdmin({ remove: "Post removed", warn: "Owner warned", dismiss: "Post report dismissed" }[action], shortText);
  });
}

// ---------- People ----------

// Suspends a person (they cannot sign in) or lets them back in.
export async function suspendUserAction(input: unknown): Promise<Result> {
  return asAdmin(z.object({ userId: id, suspend: z.boolean(), reason: z.string().trim().max(500) }), input, async ({ userId, suspend, reason }, adminId) => {
    if (userId === adminId) return "You cannot suspend yourself.";
    if (suspend && reason.length < 3) return "Please write a short reason for your own records.";
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
    if (!user) return "This person could not be found.";
    const state = { suspendedAt: suspend ? new Date() : null, suspendReason: suspend ? reason : null };
    await prisma.accountState.upsert({ where: { userId }, create: { userId, ...state }, update: state });
    // Kind words of a suspended person are not shown on the first page.
    updateTag(KIND_WORDS_TAG);
    await logAdmin(suspend ? "Person suspended" : "Person let back in", `${user.name}${reason ? `: ${reason}` : ""}`);
  });
}

// Changes someone's level or teacher role.
export async function setUserRoleAction(input: unknown): Promise<Result> {
  return asAdmin(z.object({ userId: id, role: z.enum(["beginner", "learner", "advanced", "teacher"]) }), input, async ({ userId, role }) => {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, role: true } });
    if (!user) return "This person could not be found.";
    if (user.role === role) return "This person already has that role.";
    await prisma.user.update({ where: { id: userId }, data: { role, isTeacher: role === "teacher" }, select: { id: true } });
    // A teacher's profile is always public, so people who asked to follow become followers.
    if (role === "teacher") await acceptRequests(userId);
    // A person who stops being a teacher loses their teaching videos and the permission. The admin keeps their own.
    if (user.role === "teacher" && !(await isMistakeReportAdmin(userId))) await removeAllTeachingVideos(userId);
    await notify({ userId, type: "admin_message", message: `The admin changed your role to ${role}.`, link: `/people/${userId}` });
    await logAdmin("Role changed", `${user.name}: ${user.role} → ${role}`);
  });
}

// ---------- Native speaker badge ----------

// The admin's answer to a person who asked for the Native speaker badge.
export async function decideNativeAction(input: unknown): Promise<Result> {
  return asAdmin(z.object({ userId: id, approve: z.boolean(), message: z.string().trim().max(500) }), input, async ({ userId, approve, message }) => {
    if (!approve && message.length < 3) return "Please write a short reason. The person will read it.";
    const done = await prisma.$transaction(async (tx) => {
      const changed = await tx.nativeSpeakerRequest.updateMany({ where: { userId, status: "waiting" }, data: { status: approve ? "approved" : "declined", message: approve ? null : message, reviewedAt: new Date() } });
      if (!changed.count) return null;
      // The level stays saved in "role", so it can come back if the badge is taken away later.
      return tx.user.update({ where: { id: userId }, data: approve ? { nativeSpeaker: true } : {}, select: { name: true } });
    });
    if (!done) return "This request was already answered.";
    await notify({ userId, type: "admin_message", message: approve ? "You now have the Native speaker badge. Thank you for helping learners!" : `Your request for the Native speaker badge was not approved. Reason: ${message}`, link: approve ? `/people/${userId}` : "/me/settings/profile" });
    await logAdmin(approve ? "Native badge given" : "Native badge request declined", done.name);
  });
}

// Takes the Native speaker badge away. The person goes back to their last level.
export async function removeNativeBadgeAction(input: unknown): Promise<Result> {
  return asAdmin(z.object({ userId: id, message: z.string().trim().min(3, "Please write a short reason. The person will read it.").max(500) }), input, async ({ userId, message }) => {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, nativeSpeaker: true } });
    if (!user?.nativeSpeaker) return "This person does not have the badge any more.";
    await prisma.user.update({ where: { id: userId }, data: { nativeSpeaker: false }, select: { id: true } });
    // Remembered like a "no", so the person waits two weeks before asking again.
    const answer = { status: "declined", message, reviewedAt: new Date() };
    await ifReady(() => prisma.nativeSpeakerRequest.upsert({ where: { userId }, create: { userId, ...answer }, update: answer }), null);
    await notify({ userId, type: "admin_message", message: `The Native speaker badge was taken away. Reason: ${message}`, link: "/me/settings/profile" });
    await logAdmin("Native badge removed", `${user.name}: ${message}`);
  });
}

// ---------- Feedback ----------

// Marks a message as read, hides it, shows a kind word on the first page, or deletes the message.
export async function feedbackAction(input: unknown): Promise<Result> {
  return asAdmin(z.object({ id, action: z.enum(["read", "hidden", "shown", "delete"]) }), input, async ({ id: feedbackId, action }) => {
    const row = await prisma.feedback.findUnique({ where: { id: feedbackId }, select: { kind: true, mayShow: true, user: { select: { name: true } } } });
    if (!row) return "This message is already gone.";
    if (action === "shown") {
      // Permission check: only kind words, and only when the person ticked the box.
      if (row.kind !== "kind" || !row.mayShow) return "This person did not allow you to show these words.";
      const shown = await prisma.feedback.count({ where: { status: "shown", id: { not: feedbackId } } });
      if (shown >= KIND_WORDS_MAX) return `The first page already shows ${KIND_WORDS_MAX} kind words. Please hide one first.`;
    }
    if (action === "delete") await prisma.feedback.delete({ where: { id: feedbackId }, select: { id: true } });
    else await prisma.feedback.update({ where: { id: feedbackId }, data: { status: action }, select: { id: true } });
    updateTag(KIND_WORDS_TAG);
    await logAdmin({ read: "Feedback read", hidden: "Feedback hidden", shown: "Kind word on the first page", delete: "Feedback deleted" }[action], row.user.name);
  });
}

// ---------- Loose videos ----------

// Deletes one video file that no application uses. It runs only when the admin pressed Delete and confirmed.
// "draft" is true for a video in an unfinished form. Then it is taken out of that form first.
export async function deleteLooseVideoAction(input: unknown): Promise<Result> {
  return asAdmin(z.object({ path: z.string().max(200).refine(isVideoPath, "This video could not be found."), draft: z.boolean() }), input, async ({ path, draft }) => {
    if (!videoToken()) return "The video store is not connected. Please check the setting in Vercel.";
    // Checked again here, because the person may have sent the application a moment ago.
    const used = await prisma.teacherProfile.findFirst({ where: { OR: [{ videoPath: path }, { pendingVideoPath: path }] }, select: { userId: true } });
    if (used) return "An application uses this video now. Please look under Teacher applications.";
    const unfinished = await ifReady(() => prisma.teacherDraft.findFirst({ where: { videoPath: path }, select: { userId: true, updatedAt: true } }), null);
    if (unfinished && !draft) return "This video is in an unfinished form now. Please reload the page.";
    // The date of the last change stays, because the person did not change anything.
    if (unfinished) await prisma.teacherDraft.updateMany({ where: { userId: unfinished.userId, videoPath: path }, data: { videoPath: null, updatedAt: unfinished.updatedAt } });
    await deleteVideoFile(path);
    await logAdmin("Loose video deleted", path);
  });
}

// ---------- Lessons ----------

const lessonSchema = z.object({
  id,
  title: words(120),
  titleEnglish: words(120),
  descriptionPinyin: words(1500),
  description: words(1500),
  objectives: z.array(z.object({ py: words(300), en: words(300) })).max(12),
  vocabulary: z.array(z.object({ pinyin: words(120), meaning: words(200) })).max(60),
  isActive: z.boolean(),
});

// Saves the words of a lesson. The hidden audio text of each phrase is kept as it is.
export async function saveLessonAction(input: unknown): Promise<Result> {
  return asAdmin(lessonSchema, input, async ({ id: lessonId, objectives, vocabulary, ...lesson }) => {
    const old = await prisma.lesson.findUnique({ where: { id: lessonId }, select: { vocabulary: true } });
    const oldWords = Array.isArray(old?.vocabulary) ? (old.vocabulary as { speech?: string }[]) : null;
    if (!oldWords || oldWords.length !== vocabulary.length) return "This lesson changed in the meantime. Please open it again.";
    await prisma.lesson.update({
      where: { id: lessonId },
      data: {
        ...lesson,
        objectives: objectives.map((item) => item.en),
        objectivesPinyin: objectives.map((item) => item.py),
        vocabulary: vocabulary.map((item, index) => ({ ...oldWords[index], ...item })),
      },
      select: { id: true },
    });
    await logAdmin("Lesson changed", `${lesson.title} / ${lesson.titleEnglish}`);
  });
}

// ---------- Settings ----------

// Turns one switch on or off for the whole app.
export async function setSwitchAction(input: unknown): Promise<Result> {
  return asAdmin(z.object({ key: z.enum(Object.keys(SWITCHES) as [SwitchKey, ...SwitchKey[]]), on: z.boolean() }), input, async ({ key, on }) => {
    const value = on ? "on" : "off";
    await prisma.appSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
    // The first page and About remember the picture, so they are told about the change.
    updateTag(FOUNDER_PHOTO_TAG);
    await logAdmin("Setting changed", `${SWITCHES[key].label.en}: ${value}`);
  });
}

// ---------- Announcement ----------

// Shows a new message at the top of the app. The old one is switched off, not deleted.
export async function saveAnnouncementAction(input: unknown): Promise<Result> {
  return asAdmin(z.object({ py: words(200), en: words(300) }), input, async (message) => {
    await prisma.$transaction([
      prisma.announcement.updateMany({ where: { active: true }, data: { active: false } }),
      prisma.announcement.create({ data: message, select: { id: true } }),
    ]);
    await logAdmin("Announcement shown", `${message.py} / ${message.en}`);
  });
}

export async function stopAnnouncementAction(): Promise<Result> {
  return asAdmin(z.undefined(), undefined, async () => {
    await prisma.announcement.updateMany({ where: { active: true }, data: { active: false } });
    await logAdmin("Announcement stopped", "");
  });
}
