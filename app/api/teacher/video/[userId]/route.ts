import { isMistakeReportAdmin } from "@/lib/admin";
import { auth } from "@/lib/auth";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { videoPlayUrl } from "@/lib/video";

// Opens the private application video of one person. Only the admin may watch it.
export async function GET(_request: Request, { params }: { params: Promise<{ userId: string }> }) {
  const notFound = () => Response.json({ error: "Not found." }, { status: 404 });
  // Permission check: the video is private proof for the admin. Everybody else, also the applicant,
  // gets "not found", so nobody can even learn that a video exists.
  const session = await auth();
  const viewerId = session?.user?.id;
  if (!viewerId || !(await isMistakeReportAdmin(viewerId))) return notFound();

  const { userId } = await params;
  const profile = await ifReady(() => prisma.teacherProfile.findUnique({ where: { userId }, select: { videoPath: true } }), null);
  if (!profile?.videoPath) return notFound();
  const url = await videoPlayUrl(profile.videoPath);
  // "no-store" because the link to the file stops working after a few minutes.
  return url ? new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "private, no-store" } }) : notFound();
}
