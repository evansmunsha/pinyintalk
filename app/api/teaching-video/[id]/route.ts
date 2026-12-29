import { auth } from "@/lib/auth";
import { openableVideo, teachingVideoUrl } from "@/lib/teaching-videos";

// Plays one teaching video. Only for signed in people, and only videos they may see.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const notFound = () => Response.json({ error: "Not found." }, { status: 404 });
  const viewerId = (await auth())?.user?.id;
  if (!viewerId) return notFound();
  const video = await openableVideo((await params).id, viewerId);
  const url = video ? await teachingVideoUrl(video.path) : null;
  // "no-store" because the link to the file stops working after a few minutes.
  return url ? new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "private, no-store" } }) : notFound();
}
