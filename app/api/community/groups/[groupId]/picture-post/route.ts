import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { auth } from "@/lib/auth";
import { communityProblem } from "@/lib/community-gate";
import { picturePostSchema } from "@/lib/community-schemas";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { groupRights } from "@/lib/group-rights";
import { textProblem } from "@/lib/link-permission";
import { NOT_READY } from "@/lib/new-tables";
import { readPicture, removePictures, savePicture } from "@/lib/picture-upload";
import { pictureName, postExtrasReady } from "@/lib/post-extra";
import { tellAboutNewPost } from "@/lib/post-notices";
import prisma from "@/lib/prisma";
import { postPictureFolder } from "@/lib/profile-picture";

export const runtime = "nodejs";

const no = (error: string, status: number) => Response.json({ error }, { status });

// Saves a post with a picture in a group. Only the teacher of the group and the admin can do this.
// It is one of the 10 posts a person may write in a day.
export async function POST(request: Request, { params }: { params: Promise<{ groupId: string }> }) {
  const userId = (await auth())?.user?.id;
  if (!userId) return no("Your session expired. Sign in and try again.", 401);
  const rights = await groupRights(userId, (await params).groupId.slice(0, 60));
  if (!rights?.teaches) return no("Only the teacher of this group can do this.", 403);
  const gate = await communityProblem(userId);
  if (gate) return no(gate, 403);
  if (!(await rateLimitTake(`group-picture:${userId}`, 10, 60_000)).allowed) return no("Too many image uploads. Please wait a moment.", 429);
  if (!(await postExtrasReady())) return no(NOT_READY, 503);

  const read = await readPicture(request, { tag: "picture-post", resize: (image) => image.resize(1200, 1200, { fit: "inside", withoutEnlargement: true }) });
  if (read instanceof Response) return read;
  const parsed = picturePostSchema.safeParse({ text: read.form.get("text"), meaning: read.form.get("meaning") ?? "", alt: read.form.get("alt") ?? "" });
  if (!parsed.success) return no(parsed.error.issues[0]?.message ?? "Invalid input", 400);
  const { text, meaning, alt } = parsed.data;
  const problem = await textProblem(userId, [text, meaning, alt]);
  if (problem) return no(problem, 403);

  const groupId = rights.group.id;
  const url = await savePicture(`${postPictureFolder(userId)}${pictureName(randomUUID(), read.width, read.height)}`, read.picture);
  if (!url) return no("The new photo could not be saved. Please try again later.", 502);
  try {
    const midnight = new Date();
    midnight.setUTCHours(0, 0, 0, 0);
    const postId = await prisma.$transaction(async (tx) => {
      if ((await tx.communityQuestion.count({ where: { userId, createdAt: { gte: midnight } } })) >= 10) return null;
      const post = await tx.communityQuestion.create({ data: { userId, text, meaning: meaning || null, level: "", groupId }, select: { id: true } });
      await tx.$executeRaw`INSERT INTO "PostExtra" ("questionId", "pictureUrl", "pictureAlt") VALUES (${post.id}, ${url}, ${alt || null})`;
      return post.id;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    if (!postId) {
      await removePictures([url]);
      return no("You’ve reached today’s limit of 10 community posts.", 429);
    }
    after(() => tellAboutNewPost(postId));
  } catch (error) {
    console.error("[picture-post] could not be saved:", error);
    await removePictures([url]);
    return no("This could not be saved. Please try again.", 500);
  }
  revalidatePath(`/community/groups/${groupId}`);
  return Response.json({ ok: true });
}
