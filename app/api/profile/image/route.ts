import { randomUUID } from "node:crypto";
import { put, del } from "@vercel/blob";
import { revalidateTag } from "next/cache";
import { adminUserId } from "@/lib/admin";
import { logAdmin } from "@/lib/admin-log";
import { FOUNDER_PHOTO_TAG } from "@/lib/founder-photo";
import { deleteOldPictures, pictureFolder, pictureToken } from "@/lib/profile-picture";
import sharp from "sharp";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { rateLimitTake } from "@/lib/db-rate-limit";

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const MIME_FORMATS: Record<string, string> = {
  "image/jpeg": "jpeg",
  "image/png": "png",
  "image/webp": "webp",
};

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

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_FILE_SIZE + 65_536) {
    console.warn("[profile-image] request rejected: upload exceeds 2 MB");
    return Response.json({ error: "This image is too large. Choose a JPG, PNG, or WebP under 2 MB." }, { status: 413 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch (error) {
    console.error("[profile-image] request body could not be read:", error);
    return Response.json({ error: "The image upload could not be read. Choose the file again and retry." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    console.warn("[profile-image] request rejected: no image file received");
    return Response.json({ error: "No image file was received. Choose a file and retry." }, { status: 400 });
  }
  if (file.size === 0) {
    return Response.json({ error: "The selected image is empty. Choose another file." }, { status: 400 });
  }
  if (file.size > MAX_FILE_SIZE) {
    console.warn(`[profile-image] request rejected: file too large (${file.size} bytes)`);
    return Response.json({ error: "This image is too large. Choose a JPG, PNG, or WebP under 2 MB." }, { status: 413 });
  }
  if (!MIME_FORMATS[file.type]) {
    console.warn(`[profile-image] request rejected: unsupported file type (${file.type || "unknown"})`);
    return Response.json({ error: "This file type is not supported. Choose a JPG, PNG, or WebP image." }, { status: 400 });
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

  let processed: Buffer;
  try {
    const input = Buffer.from(await file.arrayBuffer());
    const image = sharp(input, { failOn: "error", limitInputPixels: 25_000_000 });
    const metadata = await image.metadata();
    if (metadata.format !== MIME_FORMATS[file.type]) {
      console.warn("[profile-image] request rejected: file contents do not match declared type");
      return Response.json({ error: "The image contents do not match the selected file type." }, { status: 400 });
    }
    processed = await image
      .rotate()
      .resize(512, 512, { fit: "cover", position: "centre" })
      .webp({ quality: 82 })
      .toBuffer();
  } catch (error) {
    console.error("[profile-image] image processing failed:", error);
    return Response.json({ error: "This image could not be processed. Choose another JPG, PNG, or WebP and retry." }, { status: 400 });
  }

  const profileToken = pictureToken();
  if (!profileToken) {
    console.error("[profile-image] profile Blob token missing; expected PROFILE_READ_WRITE_TOKEN or PROFILE_BLOB_READ_WRITE_TOKEN");
    return Response.json({ error: "The profile image store is not connected to this deployment. Check the Production Blob token in Vercel, then retry." }, { status: 500 });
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
    return Response.json({ error: "The profile image store rejected the upload. Check Vercel Logs and retry." }, { status: 502 });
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
