"use server";

// Server actions for teachers: apply, edit the teaching profile, and the admin's decisions.
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { isMistakeReportAdmin } from "@/lib/admin";
import { logAdmin } from "@/lib/admin-log";
import { isMissingTable, NOT_READY } from "@/lib/new-tables";
import { notify } from "@/lib/notify";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { REAPPLY_DAYS, teacherFormSchema } from "@/lib/teacher-options";
import { cleanVideos, isOwnVideo } from "@/lib/video";

type Result = { ok: true } | { ok: false; error: string };
const FORM_PAGE = "/community/teacher-application";

// Sends an application, or saves changes for someone who already teaches.
export async function saveTeacherProfileAction(input: unknown): Promise<Result> {
  const userId = await requireUserId();
  const parsed = teacherFormSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const form = parsed.data;

  try {
    const [user, current, last] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { role: true, profileImageUrl: true } }),
      prisma.teacherProfile.findUnique({ where: { userId } }),
      prisma.teacherApplication.findFirst({ where: { userId }, orderBy: { createdAt: "desc" }, select: { status: true, reviewedAt: true } }),
    ]);
    if (!user) return { ok: false, error: "Your account could not be found." };
    if (!user.profileImageUrl) return { ok: false, error: "Please add a photo of your face first." };
    // A new video must be this person's own upload. An old one was checked before.
    const knownVideo = form.videoPath !== null && (form.videoPath === current?.videoPath || form.videoPath === current?.pendingVideoPath);
    if (form.videoPath && !knownVideo && !(await isOwnVideo(userId, form.videoPath))) return { ok: false, error: "The video could not be found. Please upload it again." };

    const answers = {
      displayName: form.displayName,
      livingIn: form.livingIn || null,
      languages: form.languages,
      nativeMandarin: form.nativeMandarin,
      bio: form.bio,
      yearsTeaching: form.yearsTeaching,
      topics: form.topics,
      levelsTaught: form.levelsTaught,
      lessonUrl: form.lessonUrl || null,
    };
    let keep: Array<string | null>;

    if (user.role === "teacher") {
      const published = current?.publishedAt ?? null;
      // A new country or video waits for the admin. Learners keep seeing the old one until then.
      const newVideo = form.videoPath && form.videoPath !== current?.videoPath ? form.videoPath : null;
      const newCountry = published && form.country !== current?.country ? form.country : null;
      // Removing a video needs no check.
      const videoPath = form.videoPath === null ? null : current?.videoPath ?? null;
      await prisma.teacherProfile.upsert({
        where: { userId },
        create: { userId, ...answers, country: form.country, pendingVideoPath: newVideo, rulesAgreedAt: new Date(), publishedAt: new Date() },
        update: { ...answers, country: published ? undefined : form.country, videoPath, pendingCountry: newCountry, pendingVideoPath: newVideo, publishedAt: published ?? new Date() },
      });
      keep = [videoPath, newVideo];
    } else {
      if (last?.status === "pending") return { ok: false, error: "Your application is already being checked." };
      // After a "no", people wait two weeks, so the admin is not asked again and again.
      if (last?.status === "rejected" && last.reviewedAt && Date.now() < last.reviewedAt.getTime() + REAPPLY_DAYS * 86_400_000) {
        return { ok: false, error: `You can apply again ${REAPPLY_DAYS} days after the last answer.` };
      }
      const saved = { ...answers, country: form.country, videoPath: form.videoPath, pendingCountry: null, pendingVideoPath: null, rulesAgreedAt: new Date(), publishedAt: null };
      const sent = await prisma.$transaction(async (tx) => {
        // Checked again inside the transaction, so two quick taps cannot make two applications.
        if (await tx.teacherApplication.findFirst({ where: { userId, status: "pending" }, select: { id: true } })) return false;
        await tx.teacherProfile.upsert({ where: { userId }, create: { userId, ...saved }, update: saved });
        await tx.teacherApplication.create({ data: { userId, note: form.bio, languages: form.languages.map((item) => item.name), teachingTopics: form.topics, lessonLinks: form.lessonUrl ? [form.lessonUrl] : [] }, select: { id: true } });
        return true;
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      if (!sent) return { ok: false, error: "Your application is already being checked." };
      keep = [form.videoPath];
    }
    after(() => cleanVideos(userId, keep));
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[teacher] could not save teaching profile:", error);
    return { ok: false, error: "Your answers could not be saved. Please try again." };
  }
  revalidatePath(FORM_PAGE);
  revalidatePath("/admin", "layout");
  revalidatePath(`/people-rebuilt/${userId}`);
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

// The admin's answer to a new country or video from someone who already teaches.
export async function decideTeacherChangeAction(input: unknown): Promise<Result> {
  const adminId = await requireUserId();
  if (!(await isMistakeReportAdmin(adminId))) return { ok: false, error: "You are not allowed to do that." };
  const parsed = z.object({ userId: z.string().min(1).max(60), approve: z.boolean(), message: z.string().trim().max(1000) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "This change could not be reviewed." };
  const { userId, approve, message } = parsed.data;
  try {
    const profile = await prisma.teacherProfile.findUnique({ where: { userId }, select: { displayName: true, country: true, videoPath: true, pendingCountry: true, pendingVideoPath: true } });
    if (!profile || (!profile.pendingCountry && !profile.pendingVideoPath)) return { ok: false, error: "This change was already reviewed." };
    const country = approve ? profile.pendingCountry ?? profile.country : profile.country;
    const videoPath = approve ? profile.pendingVideoPath ?? profile.videoPath : profile.videoPath;
    // The old values are part of the search, so a change sent a moment ago is never approved unseen.
    const saved = await prisma.teacherProfile.updateMany({
      where: { userId, pendingCountry: profile.pendingCountry, pendingVideoPath: profile.pendingVideoPath },
      data: { country, videoPath, pendingCountry: null, pendingVideoPath: null },
    });
    if (!saved.count) return { ok: false, error: "The teacher just changed this again. Please look once more." };
    after(() => cleanVideos(userId, [videoPath]));
    await notify({ userId, type: "admin_message", message: approve ? "Your new teacher details are approved." : `Your new teacher details were not approved. ${message}`.trim(), link: approve ? `/people/${userId}` : FORM_PAGE });
    await logAdmin(`Teacher change ${approve ? "approved" : "declined"}`, profile.displayName);
  } catch (error) {
    console.error("[teacher] could not review change:", error);
    return { ok: false, error: "This change could not be reviewed. Please try again." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
