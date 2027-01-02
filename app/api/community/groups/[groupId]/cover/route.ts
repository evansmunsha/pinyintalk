import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { communityProblem } from "@/lib/community-gate";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { coversReady, saveCover } from "@/lib/group-cover";
import { groupRights } from "@/lib/group-rights";
import { textProblem } from "@/lib/link-permission";
import { NOT_READY } from "@/lib/new-tables";
import { readPicture, removePictures, savePicture } from "@/lib/picture-upload";
import { coverFolder } from "@/lib/profile-picture";

export const runtime = "nodejs";

const no = (error: string, status: number) => Response.json({ error }, { status });

// Saves a new cover picture of a group, cut to three times as wide as it is high. Only the person who made the group and the admin
// can do this. The old file is deleted only after the new one is saved.
export async function POST(request: Request, { params }: { params: Promise<{ groupId: string }> }) {
  const userId = (await auth())?.user?.id;
  if (!userId) return no("Your session expired. Sign in and try again.", 401);
  const rights = await groupRights(userId, (await params).groupId.slice(0, 60));
  if (!rights?.runs) return no("Only the teacher of this group can do this.", 403);
  const gate = await communityProblem(userId);
  if (gate) return no(gate, 403);
  // The same limit as for profile pictures: 10 a minute.
  if (!(await rateLimitTake(`group-picture:${userId}`, 10, 60_000)).allowed) return no("Too many image uploads. Please wait a moment.", 429);
  if (!(await coversReady())) return no(NOT_READY, 503);

  const read = await readPicture(request, { tag: "group-cover", resize: (image) => image.resize(1200, 400, { fit: "cover", position: "centre" }) });
  if (read instanceof Response) return read;
  const alt = String(read.form.get("alt") ?? "").trim().slice(0, 120);
  const problem = await textProblem(userId, [alt]);
  if (problem) return no(problem, 403);

  const { group } = rights;
  const url = await savePicture(`${coverFolder(group.ownerId, group.id)}${randomUUID()}.webp`, read.picture);
  if (!url) return no("The new photo could not be saved. Please try again later.", 502);
  let old: string | null;
  try {
    old = await saveCover(group.id, { url, alt: alt || null });
  } catch (error) {
    console.error("[group-cover] could not be saved:", error);
    // Nobody uses the new file. The old cover stays as it was.
    await removePictures([url]);
    return no("This could not be saved. Please try again.", 500);
  }
  await removePictures([old]);
  revalidatePath("/community/groups");
  revalidatePath(`/community/groups/${group.id}`);
  return Response.json({ ok: true });
}
