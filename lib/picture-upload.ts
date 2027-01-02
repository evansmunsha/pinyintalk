import "server-only";
import { del, put } from "@vercel/blob";
import sharp, { type Sharp } from "sharp";
import { pictureToken } from "@/lib/profile-picture";

// The one way a picture comes into the app: profile pictures, covers of groups and pictures in posts all use it.
// It checks the size, the type and the real contents, makes the picture smaller and saves it as WebP. That also takes out
// hidden facts like the place where a photo was made.

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const MIME_FORMATS: Record<string, string> = { "image/jpeg": "jpeg", "image/png": "png", "image/webp": "webp" };

const no = (error: string, status: number) => Response.json({ error }, { status });
const TOO_BIG = "This image is too large. Choose a JPG, PNG, or WebP under 2 MB.";

// Reads the form of an upload. It gives the form and the finished picture, or the answer to send back when something is wrong.
export async function readPicture(request: Request, { tag, resize }: { /** For the log. */ tag: string; resize: (image: Sharp) => Sharp }): Promise<{ form: FormData; picture: Buffer; width: number; height: number } | Response> {
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_FILE_SIZE + 65_536) return no(TOO_BIG, 413);
  let form: FormData;
  try {
    form = await request.formData();
  } catch (error) {
    console.error(`[${tag}] request body could not be read:`, error);
    return no("The image upload could not be read. Choose the file again and retry.", 400);
  }
  const file = form.get("file");
  if (!(file instanceof File)) return no("No image file was received. Choose a file and retry.", 400);
  if (file.size === 0) return no("The selected image is empty. Choose another file.", 400);
  if (file.size > MAX_FILE_SIZE) return no(TOO_BIG, 413);
  if (!MIME_FORMATS[file.type]) return no("This file type is not supported. Choose a JPG, PNG, or WebP image.", 400);
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { failOn: "error", limitInputPixels: 25_000_000 });
    if ((await image.metadata()).format !== MIME_FORMATS[file.type]) return no("The image contents do not match the selected file type.", 400);
    const { data, info } = await resize(image.rotate()).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
    return { form, picture: data, width: info.width, height: info.height };
  } catch (error) {
    console.error(`[${tag}] image processing failed:`, error);
    return no("This image could not be processed. Choose another JPG, PNG, or WebP and retry.", 400);
  }
}

// Saves a finished picture in the public picture store. Null when that did not work.
export async function savePicture(path: string, picture: Buffer): Promise<string | null> {
  const token = pictureToken();
  if (!token) {
    console.error("[pictures] PROFILE_READ_WRITE_TOKEN is missing");
    return null;
  }
  try {
    return (await put(path, picture, { access: "public", token, addRandomSuffix: false, contentType: "image/webp", cacheControlMaxAge: 31_536_000 })).url;
  } catch (error) {
    console.error("[pictures] could not be saved:", error);
    return null;
  }
}

// Deletes the files of pictures nobody uses any more. A problem is only logged: the thing the person did is already saved.
export async function removePictures(urls: Array<string | null | undefined>): Promise<void> {
  const token = pictureToken();
  const old = urls.filter((url): url is string => Boolean(url));
  if (!token || old.length === 0) return;
  await del(old, { token }).catch((error) => console.error("[pictures] old files could not be removed:", error instanceof Error ? error.name : "unknown"));
}
