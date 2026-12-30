import { notFound, openWelcomeVideo } from "@/app/api/welcome-video/open";

// The captions of a welcome video: pinyin on the first line, English on the second.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const video = await openWelcomeVideo(request, (await params).id);
  return video?.captions ? new Response(video.captions, { headers: { "Content-Type": "text/vtt; charset=utf-8", "X-Content-Type-Options": "nosniff" } }) : notFound();
}
