import { isMistakeReportAdmin } from "@/lib/admin";
import { auth } from "@/lib/auth";
import { hasBlockBetweenUsers } from "@/lib/community-access";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { videoPlayUrl } from "@/lib/video";

// Opens a teacher's introduction video. The page asks for this only after a tap on play.
export async function GET(request: Request, { params }: { params: Promise<{ userId: string }> }) {
  const notFound = Response.json({ error: "Not found." }, { status: 404 });
  const session = await auth();
  const viewerId = session?.user?.id;
  if (!viewerId) return Response.json({ error: "Please sign in." }, { status: 401 });

  const { userId } = await params;
  const profile = await ifReady(
    () => prisma.teacherProfile.findUnique({ where: { userId }, select: { videoPath: true, pendingVideoPath: true, publishedAt: true, user: { select: { role: true } } } }),
    null,
  );
  if (!profile) return notFound;

  // Permission check: videos that are not approved yet are only for the teacher and the admin.
  const trusted = viewerId === userId || (await isMistakeReportAdmin(viewerId));
  if (!trusted && (!profile.publishedAt || profile.user.role !== "teacher" || (await hasBlockBetweenUsers(viewerId, userId)))) return notFound;
  const wantsPending = trusted && new URL(request.url).searchParams.get("version") === "new";
  const path = wantsPending ? profile.pendingVideoPath : profile.videoPath;
  if (!path) return notFound;
  const url = await videoPlayUrl(path);
  return url ? new Response(null, { status: 302, headers: { Location: url } }) : notFound;
}
