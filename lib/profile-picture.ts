import "server-only";
import { del, list } from "@vercel/blob";

// Profile pictures live in the public picture store. Each person has one, in a folder with their own id.

export const pictureToken = () => process.env.PROFILE_READ_WRITE_TOKEN || process.env.PROFILE_BLOB_READ_WRITE_TOKEN || undefined;
export const pictureFolder = (userId: string) => `profile-images/${userId}/`;

// Removes all older pictures of a person and keeps only the given one. Call it only after the new one is saved.
export async function deleteOldPictures(userId: string, keepUrl: string): Promise<void> {
  const token = pictureToken();
  if (!token) return;
  const { blobs } = await list({ prefix: pictureFolder(userId), token });
  const old = blobs.map((blob) => blob.url).filter((url) => url !== keepUrl);
  if (old.length) await del(old, { token });
}

// The covers of the groups of a teacher, and the pictures in their posts. They are in the same store.
export const coverFolder = (ownerId: string, groupId: string) => `group-images/${ownerId}/${groupId}/`;
export const postPictureFolder = (userId: string) => `post-images/${userId}/`;

// Removes every picture of a person. Used only when the whole account is deleted.
export async function deleteAllPictures(userId: string): Promise<void> {
  await deleteOldPictures(userId, "");
  const token = pictureToken();
  if (!token) return;
  for (const prefix of [`group-images/${userId}/`, postPictureFolder(userId)]) {
    const { blobs } = await list({ prefix, token });
    if (blobs.length) await del(blobs.map((blob) => blob.url), { token });
  }
}
