import { z } from "zod";
import { auth } from "@/lib/auth";
import { isMissingTable } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { draftAnswersSchema } from "@/lib/teacher-draft";
import { deleteVideoFile, isOwnVideo } from "@/lib/video";

const bodySchema = z.object({
  answers: draftAnswersSchema,
  // Only sent when the person used a new video or removed one. "replaces" is the video that was there before.
  video: z.object({ path: z.string().max(200).nullable(), replaces: z.string().max(200).nullable() }).optional(),
});

// Saves the draft of the signed in person. The form calls it by itself a few seconds after typing, and when the person leaves the page.
export async function POST(request: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return Response.json({ error: "Please sign in." }, { status: 401 });
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "The draft could not be saved." }, { status: 400 });
  const { answers, video } = body.data;
  try {
    // A late save must not bring a draft back after the application was sent.
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, teacherApplications: { where: { status: "pending" }, take: 1, select: { id: true } } } });
    if (!user || (user.role !== "teacher" && user.teacherApplications.length > 0)) return Response.json({ error: "This form was already sent." }, { status: 409 });
    // A person can only save their own upload.
    if (video?.path && !(await isOwnVideo(userId, video.path))) return Response.json({ error: "The video could not be found. Please send it again." }, { status: 400 });

    const old = await prisma.teacherDraft.findUnique({ where: { userId }, select: { videoPath: true } });
    const saved = await prisma.teacherDraft.upsert({
      where: { userId },
      create: { userId, answers, videoPath: video?.path ?? null },
      update: { answers, ...(video ? { videoPath: video.path } : {}) },
      select: { updatedAt: true },
    });
    // The old file goes away only now, after the new one is saved. It must be the one the person saw,
    // and no application may use it.
    if (video && old?.videoPath && old.videoPath === video.replaces && old.videoPath !== video.path) {
      const used = await prisma.teacherProfile.findFirst({ where: { OR: [{ videoPath: old.videoPath }, { pendingVideoPath: old.videoPath }] }, select: { userId: true } });
      if (!used) await deleteVideoFile(old.videoPath).catch((error) => console.error("[draft] the old video could not be removed:", error));
    }
    return Response.json({ savedAt: saved.updatedAt });
  } catch (error) {
    // Before the database push there are no drafts. The form then works as before.
    if (isMissingTable(error)) return Response.json({ error: "Drafts are not switched on yet." }, { status: 503 });
    console.error("[draft] could not save:", error);
    return Response.json({ error: "The draft could not be saved." }, { status: 500 });
  }
}
