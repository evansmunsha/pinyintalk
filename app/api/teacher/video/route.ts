import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { auth } from "@/lib/auth";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { VIDEO_MAX_BYTES, VIDEO_TYPES, videoFolder, videoToken } from "@/lib/video";

const UPLOADS_PER_DAY = 3;

// Gives the browser a short permission to upload one teacher video straight to the private store.
export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return Response.json({ error: "Please sign in." }, { status: 401 });
  const token = videoToken();
  if (!token) {
    console.error("[video] VIDEO_READ_WRITE_TOKEN is missing.");
    return Response.json({ error: "Videos are not switched on yet." }, { status: 503 });
  }
  const body = (await request.json().catch(() => null)) as HandleUploadBody | null;
  // Only permission requests are handled here. The upload is checked again when the form is sent.
  if (body?.type !== "blob.generate-client-token") return Response.json({ error: "Invalid request." }, { status: 400 });

  try {
    const result = await handleUpload({
      token,
      request,
      body,
      onBeforeGenerateToken: async (pathname) => {
        // A person may only write inside their own folder.
        const name = pathname.slice(videoFolder(userId).length);
        if (!pathname.startsWith(videoFolder(userId)) || !/^[\w-]{8,60}\.(mp4|webm|mov)$/.test(name)) throw new Error("path");
        // Big files cost money to store, so there is a daily limit.
        const limit = await rateLimitTake(`teacher-video:${userId}`, UPLOADS_PER_DAY, 24 * 60 * 60 * 1000);
        if (!limit.allowed) throw new Error("limit");
        return { allowedContentTypes: VIDEO_TYPES, maximumSizeInBytes: VIDEO_MAX_BYTES, addRandomSuffix: false, allowOverwrite: false, validUntil: Date.now() + 30 * 60 * 1000 };
      },
    });
    return Response.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === "limit") return Response.json({ error: "You can upload 3 videos a day. Please try again tomorrow." }, { status: 429 });
    console.error("[video] upload permission failed:", error);
    return Response.json({ error: "The video could not be uploaded." }, { status: 400 });
  }
}
