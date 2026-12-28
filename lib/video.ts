import "server-only";
import { randomUUID } from "node:crypto";
import { del, head, issueSignedToken, list, presignUrl } from "@vercel/blob";

// Teacher introduction videos. They live in a private Blob store. The browser uploads and plays them
// directly from the store with short-lived links, so big files never pass through our server.
// Setting: VIDEO_READ_WRITE_TOKEN.

export const VIDEO_MAX_BYTES = 100 * 1024 * 1024;
export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

export const videoToken = () => process.env.VIDEO_READ_WRITE_TOKEN?.trim() || undefined;

// Every video has its owner's id in its path, so a person can only save their own upload.
export const videoFolder = (userId: string) => `teacher-videos/${userId}/`;
export const newVideoPath = (userId: string, extension: string) => `${videoFolder(userId)}${randomUUID()}.${extension}`;

// Checks that an uploaded video exists, belongs to this person, and is allowed.
export async function isOwnVideo(userId: string, path: string): Promise<boolean> {
  const token = videoToken();
  if (!token || !path.startsWith(videoFolder(userId)) || path.includes("..")) return false;
  try {
    const file = await head(path, { token });
    return file.size > 0 && file.size <= VIDEO_MAX_BYTES && VIDEO_TYPES.includes(file.contentType.split(";")[0]);
  } catch {
    return false;
  }
}

// A private link to play one video. It stops working after 15 minutes.
export async function videoPlayUrl(path: string): Promise<string | null> {
  const token = videoToken();
  if (!token) return null;
  const validUntil = Date.now() + 15 * 60 * 1000;
  const signed = await issueSignedToken({ token, pathname: path, operations: ["get"], validUntil });
  return (await presignUrl(signed, { access: "private", operation: "get", pathname: path, validUntil })).presignedUrl;
}

// Removes a video that was replaced or whose owner left.
export async function deleteVideo(path: string | null | undefined): Promise<void> {
  const token = videoToken();
  if (path && token) await del(path, { token });
}

// Removes every upload of this person except the ones still in use.
// This also clears videos that were uploaded but never sent with the form.
export async function cleanVideos(userId: string, keep: Array<string | null | undefined>): Promise<void> {
  const token = videoToken();
  if (!token) return;
  try {
    const { blobs } = await list({ prefix: videoFolder(userId), token });
    const old = blobs.map((blob) => blob.pathname).filter((path) => !keep.includes(path));
    if (old.length) await del(old, { token });
  } catch (error) {
    console.error("[video] could not remove old videos:", error);
  }
}
