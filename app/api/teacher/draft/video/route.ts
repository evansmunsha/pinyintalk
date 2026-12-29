import { auth } from "@/lib/auth";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { videoPlayUrl } from "@/lib/video";

// Lets a person watch their own uploaded application video again. It never takes a path or a name from outside,
// so nobody can open the video of another person here.
export async function GET() {
  const notFound = () => Response.json({ error: "Not found." }, { status: 404 });
  const userId = (await auth())?.user?.id;
  if (!userId) return notFound();
  const draft = await ifReady(() => prisma.teacherDraft.findUnique({ where: { userId }, select: { videoPath: true } }), null);
  const path = draft?.videoPath ?? (await ifReady(() => prisma.teacherProfile.findUnique({ where: { userId }, select: { videoPath: true } }), null))?.videoPath;
  const url = path ? await videoPlayUrl(path) : null;
  return url ? new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "private, no-store" } }) : notFound();
}
