import "server-only";
import { randomUUID } from "node:crypto";
import { del, head, issueSignedToken, list, presignUrl } from "@vercel/blob";

// Application videos of people who want to teach. They are private proof for the admin and never public.
// Do not use this store for anything else. They live in a private Blob store. The browser uploads and plays them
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

// True for a path that this app made itself. Checked before the admin opens or deletes a file by its path.
export const isVideoPath = (path: string) => /^teacher-videos\/[\w-]{1,60}\/[\w-]{8,60}\.(mp4|webm|mov)$/.test(path);

export type StoredVideo = { path: string; userId: string; sentAt: Date; megabytes: number };

// Lists every video file in the store. The page "Loose videos" compares them with the applications.
export async function listAllVideos(): Promise<StoredVideo[]> {
  const token = videoToken();
  if (!token) return [];
  const videos: StoredVideo[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: "teacher-videos/", token, cursor });
    for (const blob of page.blobs) {
      if (isVideoPath(blob.pathname)) videos.push({ path: blob.pathname, userId: blob.pathname.split("/")[1], sentAt: new Date(blob.uploadedAt), megabytes: Math.max(1, Math.round(blob.size / 1024 / 1024)) });
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return videos;
}

// Removes one video file from the store. Call it only when the admin pressed Delete and confirmed.
export async function deleteVideoFile(path: string): Promise<void> {
  await del(path, { token: videoToken() });
}

// Removes every application video of one person from the store. There is no backup.
// Call it only when the admin pressed "Delete video", or when a person deletes the whole account.
// All files are removed, because an older video can still be there after someone applied again.
export async function deleteAllVideos(userId: string): Promise<void> {
  const token = videoToken();
  if (!token) return;
  const { blobs } = await list({ prefix: videoFolder(userId), token });
  if (blobs.length) await del(blobs.map((blob) => blob.pathname), { token });
}
