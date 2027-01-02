import { randomUUID } from "node:crypto";
import { put, del } from "@vercel/blob";
import { revalidateTag } from "next/cache";
import { adminUserId } from "@/lib/admin";
import { logAdmin } from "@/lib/admin-log";
import { FOUNDER_PHOTO_TAG } from "@/lib/founder-photo";
import { deleteOldPictures, pictureFolder, pictureToken } from "@/lib/profile-picture";
import { readPicture } from "@/lib/picture-upload";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { rateLimitTake } from "@/lib/db-rate-limit";

export const runtime = "nodejs";

// Saves a new profile picture, small and square. A person keeps one picture: the old file is deleted
// only after the new one is saved and its address is in the database.
export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return Response.json({ error: "Your session expired. Sign in and try again." }, { status: 401 });

  // At most 10 uploads a minute per person, counted in the database.
  const limit = await rateLimitTake(`profile-image:${userId}`, 10, 60_000);
  if (!limit.allowed) {
    return Response.json({ error: "Too many image uploads. Please wait a moment." }, { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } });
  }

  let person: { name: string } | null;
  try {
    person = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true },
    });
  } catch (error) {
    console.error("[profile-image] database lookup failed:", error);
    return Response.json({ error: "Your account could not be checked. Please retry; if it continues, contact support." }, { status: 500 });
  }
  if (!person) return Response.json({ error: "Your account could not be found." }, { status: 404 });

  const read = await readPicture(request, { tag: "profile-image", resize: (image) => image.resize(512, 512, { fit: "cover", position: "centre" }) });
  if (read instanceof Response) return read;
  const processed = read.picture;

  const profileToken = pictureToken();
  if (!profileToken) {
    console.error("[profile-image] profile Blob token missing; expected PROFILE_READ_WRITE_TOKEN or PROFILE_BLOB_READ_WRITE_TOKEN");
    return Response.json({ error: "Profile pictures are not configured yet. Please try again later." }, { status: 500 });
  }

  let blob: Awaited<ReturnType<typeof put>>;
  try {
    blob = await put(`${pictureFolder(userId)}${randomUUID()}.webp`, processed, {
      access: "public",
      token: profileToken,
      addRandomSuffix: false,
      contentType: "image/webp",
      cacheControlMaxAge: 31_536_000,
    });
  } catch (error) {
    console.error("[profile-image] Blob upload failed:", error);
    return Response.json({ error: "The new photo could not be saved. Please try again later." }, { status: 502 });
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: { profileImageUrl: blob.url },
      select: { id: true },
    });
  } catch (error) {
    console.error("[profile-image] database save failed after Blob upload:", error);
    // The new file is not used by anybody, so it is taken away. The old picture stays as it was.
    await del(blob.url, { token: profileToken }).catch(() => undefined);
    return Response.json({ error: "The image uploaded, but your profile could not be updated. Retry or contact support." }, { status: 500 });
  }

  // The first page and About may show the admin's picture. They must forget the old one, because its file is deleted below.
  try {
    if ((await adminUserId()) === userId) revalidateTag(FOUNDER_PHOTO_TAG, { expire: 0 });
  } catch (error) {
    console.error("[profile-image] the first page could not be refreshed:", error);
  }

  // The upload is already good here. A problem with the old file only goes into the admin log.
  try {
    await deleteOldPictures(userId, blob.url);
  } catch (error) {
    console.error("[profile-image] old picture could not be removed:", error);
    await logAdmin("Old picture not deleted", `${person.name}: the new picture works, but the old file is still in the picture store. The next upload tries again.`);
  }

  console.info("[profile-image] upload complete: public Blob saved and profile URL updated");
  return Response.json({ profileImageUrl: blob.url });
}
