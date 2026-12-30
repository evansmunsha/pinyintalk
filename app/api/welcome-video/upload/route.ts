import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { isMistakeReportAdmin } from "@/lib/admin";
import { auth } from "@/lib/auth";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { TEACHING_VIDEO_MAX_BYTES } from "@/lib/teaching-video-rules";
import { VIDEO_TYPES, videoToken } from "@/lib/video";
import { welcomeFolder } from "@/lib/welcome-videos";

// Gives the admin a short permission to send one welcome video straight to the private store.
export async function POST(request: Request) {
  const userId = (await auth())?.user?.id;
  // Permission check: only the admin.
  if (!userId || !(await isMistakeReportAdmin(userId)) || !videoToken()) return Response.json({ error: "Not found." }, { status: 404 });
  const body = (await request.json().catch(() => null)) as HandleUploadBody | null;
  if (body?.type !== "blob.generate-client-token") return Response.json({ error: "Invalid request." }, { status: 400 });
  try {
    return Response.json(await handleUpload({
      token: videoToken(),
      request,
      body,
      onBeforeGenerateToken: async (pathname) => {
        const folder = welcomeFolder(userId);
        if (!pathname.startsWith(folder) || !/^[\w-]{8,60}\.(mp4|webm|mov)$/.test(pathname.slice(folder.length))) throw new Error("path");
        if (!(await rateLimitTake(`welcome-upload:${userId}`, 20, 86_400_000)).allowed) throw new Error("limit");
        return { allowedContentTypes: VIDEO_TYPES, maximumSizeInBytes: TEACHING_VIDEO_MAX_BYTES, addRandomSuffix: false, allowOverwrite: false, validUntil: Date.now() + 30 * 60 * 1000 };
      },
    }));
  } catch (error) {
    console.error("[welcome videos] upload permission failed:", error instanceof Error ? error.message : "unknown");
    return Response.json({ error: "The video could not be uploaded." }, { status: 400 });
  }
}
