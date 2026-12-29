import { auth } from "@/lib/auth";
import { openableVideo, readThumbnail, videoExtras } from "@/lib/teaching-videos";

// The picture a teacher chose for a video. The same rules as the video itself: only people who may watch it.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const notFound = () => Response.json({ error: "Not found." }, { status: 404 });
  const viewerId = (await auth())?.user?.id;
  if (!viewerId) return notFound();
  const video = await openableVideo((await params).id, viewerId);
  const path = video && (await videoExtras([video.id]))?.get(video.id)?.thumbPath;
  const picture = path ? await readThumbnail(path) : null;
  if (!picture) return notFound();
  // The phone keeps it for a day, to save internet. "private" means no shared cache may keep it. A new picture has a new address.
  return new Response(picture, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff" } });
}
