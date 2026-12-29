import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { auth } from "@/lib/auth";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { TEACHING_VIDEO_MAX_BYTES } from "@/lib/teaching-video-rules";
import { mayPostVideos, postingProblem, teachingVideoFolder, teachingVideoToken } from "@/lib/teaching-videos";
import { VIDEO_TYPES } from "@/lib/video";

// Gives a teacher a short permission to send one teaching video straight to the store.
export async function POST(request: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return Response.json({ error: "Please sign in." }, { status: 401 });
  // Permission check: only the admin and teachers the admin allowed.
  if (!(await mayPostVideos(userId))) return Response.json({ error: "You cannot post videos." }, { status: 403 });
  const body = (await request.json().catch(() => null)) as HandleUploadBody | null;
  if (body?.type !== "blob.generate-client-token") return Response.json({ error: "Invalid request." }, { status: 400 });
  try {
    const result = await handleUpload({
      token: teachingVideoToken(),
      request,
      body,
      onBeforeGenerateToken: async (pathname) => {
        // A person may only write inside their own folder.
        const folder = teachingVideoFolder(userId);
        if (!pathname.startsWith(folder) || !/^[\w-]{8,60}\.(mp4|webm|mov)$/.test(pathname.slice(folder.length))) throw new Error("path");
        if (await postingProblem(userId)) throw new Error("limit");
        // A few extra tries a day, in case an upload goes wrong.
        if (!(await rateLimitTake(`teaching-upload:${userId}`, 6, 86_400_000)).allowed) throw new Error("limit");
        return { allowedContentTypes: VIDEO_TYPES, maximumSizeInBytes: TEACHING_VIDEO_MAX_BYTES, addRandomSuffix: false, allowOverwrite: false, validUntil: Date.now() + 30 * 60 * 1000 };
      },
    });
    return Response.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === "limit") return Response.json({ error: "You sent many videos today. Please try again tomorrow." }, { status: 429 });
    console.error("[teaching videos] upload permission failed:", error);
    return Response.json({ error: "The video could not be uploaded." }, { status: 400 });
  }
}
