import { isMistakeReportAdmin } from "@/lib/admin";
import { auth } from "@/lib/auth";
import { isVideoPath, videoPlayUrl } from "@/lib/video";

// Opens one video file by its path. Used by the admin page "Loose videos", where no application points to the file.
export async function GET(request: Request) {
  const notFound = () => Response.json({ error: "Not found." }, { status: 404 });
  // Permission check: application videos are private to the admin. Everybody else gets "not found".
  const session = await auth();
  const viewerId = session?.user?.id;
  if (!viewerId || !(await isMistakeReportAdmin(viewerId))) return notFound();
  const path = new URL(request.url).searchParams.get("path") ?? "";
  if (!isVideoPath(path)) return notFound();
  const url = await videoPlayUrl(path);
  // "no-store" because the link to the file stops working after a few minutes.
  return url ? new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "private, no-store" } }) : notFound();
}
