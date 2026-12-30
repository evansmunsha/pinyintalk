import { notFound, openWelcomeVideo } from "@/app/api/welcome-video/open";
import { readWelcomeThumb } from "@/lib/welcome-videos";

// The preview picture of a welcome video. The phone keeps it for a day, to save internet.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const video = await openWelcomeVideo(request, (await params).id);
  const picture = video?.thumbPath ? await readWelcomeThumb(video.thumbPath) : null;
  return picture ? new Response(picture, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff" } }) : notFound();
}
