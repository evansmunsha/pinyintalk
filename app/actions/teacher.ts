"use server";

// Server actions for teachers: apply, edit the teaching profile, and the admin's decisions.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { isMistakeReportAdmin } from "@/lib/admin";
import { logAdmin } from "@/lib/admin-log";
import { acceptRequests } from "@/lib/follow";
import { textProblem } from "@/lib/link-permission";
import { ifReady, isMissingTable, NOT_READY } from "@/lib/new-tables";
import { notify } from "@/lib/notify";
import prisma from "@/lib/prisma";
import { finishCard } from "@/lib/seen-cards";
import { requireUserId } from "@/lib/session";
import { REAPPLY_DAYS, teacherFormSchema } from "@/lib/teacher-options";
import { deleteAllVideos, isOwnVideo, videoToken } from "@/lib/video";

type Result = { ok: true } | { ok: false; error: string };
const FORM_PAGE = "/me/settings/teaching";

// Sends an application, or saves changes for someone who already teaches.
export async function saveTeacherProfileAction(input: unknown): Promise<Result> {
  const userId = await requireUserId();
  const parsed = teacherFormSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const form = parsed.data;
  // The admin is the person who approves, so the admin's own profile is public at once, without an application and a video.
  const isAdmin = await isMistakeReportAdmin(userId);

  try {
    const [user, current, last] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { name: true, role: true, profileImageUrl: true } }),
      prisma.teacherProfile.findUnique({ where: { userId } }),
      prisma.teacherApplication.findFirst({ where: { userId }, orderBy: { createdAt: "desc" }, select: { status: true, reviewedAt: true } }),
    ]);
    if (!user) return { ok: false, error: "Your account could not be found." };
    if (!user.profileImageUrl) return { ok: false, error: "Please add a photo of your face first." };
    // No contact details, and links only from teachers. The lesson link has its own field and is checked by the form rules.
    const problem = await textProblem(userId, [form.bio, ...form.languages.map((item) => item.name)]);
    if (problem) return { ok: false, error: problem };

    // The name comes from Edit profile. The old column "displayName" is only filled for a new row, and never read again.
    const answers = {
      livingIn: form.livingIn || null,
      languages: form.languages,
      nativeMandarin: form.nativeMandarin,
      bio: form.bio,
      yearsTeaching: form.yearsTeaching,
      topics: form.topics,
      levelsTaught: form.levelsTaught,
      lessonUrl: form.lessonUrl || null,
    };

    if (user.role === "teacher" || isAdmin) {
      const published = current?.publishedAt ?? null;
      // A new country waits for the admin. Learners keep seeing the old one until then.
      const newCountry = !isAdmin && published && form.country !== current?.country ? form.country : null;
      // The application video is not part of the profile, so nothing about it changes here.
      await prisma.teacherProfile.upsert({
        where: { userId },
        create: { userId, displayName: user.name, ...answers, country: form.country, rulesAgreedAt: new Date(), publishedAt: new Date() },
        update: { ...answers, country: newCountry ? undefined : form.country, pendingCountry: newCountry, publishedAt: published ?? new Date() },
      });
      // Find a teacher shows only people with the Teacher role.
      if (user.role !== "teacher") {
        await prisma.user.update({ where: { id: userId }, data: { role: "teacher", isTeacher: true }, select: { id: true } });
        await acceptRequests(userId);
      }
      // The welcome card for new teachers has done its work.
      await finishCard(userId, "teacher-welcome");
    } else {
      if (last?.status === "pending") return { ok: false, error: "Your application is already being checked." };
      // After a "no", people wait two weeks, so the admin is not asked again and again.
      if (last?.status === "rejected" && last.reviewedAt && Date.now() < last.reviewedAt.getTime() + REAPPLY_DAYS * 86_400_000) {
        return { ok: false, error: `You can apply again ${REAPPLY_DAYS} days after the last answer.` };
      }
      // The video sent before may be used again only when the admin asked for more information.
      // A new application needs a new video. While the video store is not connected, no video is asked for.
      if (videoToken()) {
        const sameVideo = form.videoPath !== null && form.videoPath === current?.videoPath;
        if (!form.videoPath || (sameVideo && last?.status !== "more_information")) return { ok: false, error: "Please record your video first, then tap “Use this video”." };
        // A new video must be this person's own upload.
        if (!sameVideo && !(await isOwnVideo(userId, form.videoPath))) return { ok: false, error: "The video could not be found. Please send it again." };
      }
      // Without the video store, a video that was sent before stays in the database.
      const videoPath = videoToken() ? form.videoPath : current?.videoPath ?? null;
      const saved = { ...answers, country: form.country, videoPath, videoDeletedAt: null, pendingCountry: null, rulesAgreedAt: new Date(), publishedAt: null };
      const sent = await prisma.$transaction(async (tx) => {
        // Checked again inside the transaction, so two quick taps cannot make two applications.
        if (await tx.teacherApplication.findFirst({ where: { userId, status: "pending" }, select: { id: true } })) return false;
        await tx.teacherProfile.upsert({ where: { userId }, create: { userId, displayName: user.name, ...saved }, update: saved });
        await tx.teacherApplication.create({ data: { userId, note: form.bio, languages: form.languages.map((item) => item.name), teachingTopics: form.topics, lessonLinks: form.lessonUrl ? [form.lessonUrl] : [] }, select: { id: true } });
        return true;
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      if (!sent) return { ok: false, error: "Your application is already being checked." };
    }
    // Everything is saved now, so the draft is not needed any more. Its video belongs to the application.
    await ifReady(() => prisma.teacherDraft.deleteMany({ where: { userId } }), null);
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[teacher] could not save teaching profile:", error);
    return { ok: false, error: "Your answers could not be saved. Please try again." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

// The admin's answer to an application. "more_information" lets the person edit and send again at once.
export async function decideTeacherAction(input: unknown): Promise<Result> {
  const adminId = await requireUserId();
  // Permission check: only the admin can make someone a teacher.
  if (!(await isMistakeReportAdmin(adminId))) return { ok: false, error: "You are not allowed to do that." };
  const parsed = z.object({ applicationId: z.string().min(1).max(60), decision: z.enum(["approved", "rejected", "more_information"]), message: z.string().trim().max(1000) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "This application could not be reviewed." };
  const { applicationId, decision, message } = parsed.data;
  if (decision !== "approved" && message.length < 3) return { ok: false, error: "Please write a short reason. The person will read it." };

  try {
    const application = await prisma.$transaction(async (tx) => {
      const changed = await tx.teacherApplication.updateMany({ where: { id: applicationId, status: "pending" }, data: { status: decision, reviewerId: adminId, reviewedAt: new Date(), reviewMessage: message || null } });
      if (!changed.count) return null;
      const row = await tx.teacherApplication.findUniqueOrThrow({ where: { id: applicationId }, select: { userId: true, user: { select: { name: true } } } });
      if (decision === "approved") {
        const profile = await tx.teacherProfile.findUnique({ where: { userId: row.userId }, select: { nativeMandarin: true } });
        await tx.user.update({ where: { id: row.userId }, data: { role: "teacher", isTeacher: true, ...(profile?.nativeMandarin ? { nativeSpeaker: true } : {}) }, select: { id: true } });
        await tx.teacherProfile.updateMany({ where: { userId: row.userId }, data: { publishedAt: new Date() } });
      }
      return row;
    });
    if (!application) return { ok: false, error: "This application was already reviewed." };

    // A teacher's profile is always public, so people who asked to follow become followers.
    if (decision === "approved") await acceptRequests(application.userId).catch((error) => console.error("[teacher] follow requests were not accepted:", error));

    const notice = {
      approved: { type: "teacher_application_approved", message: `You are now a teacher on Pinyin Talk. ${message}`.trim(), link: `/people/${application.userId}` },
      rejected: { type: "teacher_application_rejected", message: `Your application was not approved. Reason: ${message}`, link: FORM_PAGE },
      more_information: { type: "teacher_application_more_information", message: `We need a little more information: ${message}`, link: FORM_PAGE },
    } as const;
    await notify({ userId: application.userId, teacherApplicationId: applicationId, ...notice[decision] });
    await logAdmin(`Teacher application: ${decision.replace("_", " ")}`, application.user.name);
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[teacher] could not review application:", error);
    return { ok: false, error: "This application could not be reviewed. Please try again." };
  }
  // The person's badge changes everywhere at once.
  revalidatePath("/", "layout");
  return { ok: true };
}

// The admin's answer to a new country from someone who already teaches.
export async function decideTeacherChangeAction(input: unknown): Promise<Result> {
  const adminId = await requireUserId();
  // Permission check: only the admin can accept a change on a teacher's profile.
  if (!(await isMistakeReportAdmin(adminId))) return { ok: false, error: "You are not allowed to do that." };
  const parsed = z.object({ userId: z.string().min(1).max(60), approve: z.boolean(), message: z.string().trim().max(1000) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "This change could not be reviewed." };
  const { userId, approve, message } = parsed.data;
  try {
    const profile = await prisma.teacherProfile.findUnique({ where: { userId }, select: { country: true, pendingCountry: true, user: { select: { name: true } } } });
    if (!profile?.pendingCountry) return { ok: false, error: "This change was already reviewed." };
    const country = approve ? profile.pendingCountry : profile.country;
    // The old value is part of the search, so a change sent a moment ago is never approved unseen.
    const saved = await prisma.teacherProfile.updateMany({
      where: { userId, pendingCountry: profile.pendingCountry },
      data: { country, pendingCountry: null },
    });
    if (!saved.count) return { ok: false, error: "The teacher just changed this again. Please look once more." };
    await notify({ userId, type: "admin_message", message: approve ? "Your new country is approved." : `Your new country was not approved. ${message}`.trim(), link: approve ? `/people/${userId}` : FORM_PAGE });
    await logAdmin(`Teacher change ${approve ? "approved" : "declined"}`, profile.user.name);
  } catch (error) {
    console.error("[teacher] could not review change:", error);
    return { ok: false, error: "This change could not be reviewed. Please try again." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

// Deletes the application video for good. It runs only when the admin presses "Delete video" and confirms.
export async function deleteApplicationVideoAction(input: unknown): Promise<Result> {
  const adminId = await requireUserId();
  // Permission check: only the admin can delete an application video.
  if (!(await isMistakeReportAdmin(adminId))) return { ok: false, error: "You are not allowed to do that." };
  const parsed = z.object({ applicationId: z.string().min(1).max(60) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "This video could not be deleted." };
  if (!videoToken()) return { ok: false, error: "The video store is not connected. Please check the setting in Vercel." };
  try {
    const application = await prisma.teacherApplication.findUnique({ where: { id: parsed.data.applicationId }, select: { userId: true, user: { select: { name: true } } } });
    if (!application) return { ok: false, error: "This application could not be found." };
    // The video belongs to the newest application. This stops an old card from deleting a video sent a moment ago.
    const newest = await prisma.teacherApplication.findFirst({ where: { userId: application.userId }, orderBy: { createdAt: "desc" }, select: { id: true } });
    if (newest?.id !== parsed.data.applicationId) return { ok: false, error: "This person applied again. Please reload the page and look at the new application." };
    // A video in an unfinished new form of this person stays.
    const draft = await ifReady(() => prisma.teacherDraft.findUnique({ where: { userId: application.userId }, select: { videoPath: true } }), null);
    await deleteAllVideos(application.userId, draft?.videoPath);
    await prisma.teacherProfile.updateMany({ where: { userId: application.userId }, data: { videoPath: null, videoDeletedAt: new Date() } });
    await logAdmin("Application video deleted", application.user.name);
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[teacher] could not delete video:", error);
    return { ok: false, error: "The video could not be deleted. Please try again." };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}
