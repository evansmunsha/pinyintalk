import { notFound, openWelcomeVideo } from "@/app/api/welcome-video/open";
import { welcomePlayUrl } from "@/lib/welcome-videos";

// Plays one welcome video. It sends the browser to a private link that stops working after 15 minutes.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const video = await openWelcomeVideo(request, (await params).id, true);
  const url = video ? await welcomePlayUrl(video.path) : null;
  return url ? new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "private, no-store" } }) : notFound();
}
