import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { validateCommunityWav } from "@/lib/community-audio";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { nativeProblem, nativeProofPath, nativeRequestsReady, nativeState } from "@/lib/native-speaker";
import { NOT_READY } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { saveAudio } from "@/lib/storage";

const fail = (error: string, status: number) => Response.json({ error }, { status });

// Saves a request for the Native speaker badge with one short voice note. Nothing changes until the admin approves.
export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return fail("Please sign in.", 401);
  try {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { nativeSpeaker: true } });
    if (!user) return fail("Please sign in again.", 401);
    if (!(await nativeRequestsReady())) return fail(NOT_READY, 503);
    const problem = nativeProblem(await nativeState(userId, user.nativeSpeaker));
    if (problem) return fail(problem, 409);

    const form = await request.formData().catch(() => null);
    const audio = await validateCommunityWav(form?.get("audio") ?? null);
    if (!audio.ok) return fail(audio.error, 400);
    if (!audio.file) return fail("Please record a short voice note first.", 400);
    const limit = await rateLimitTake(`native-speaker:${userId}`, 3, 24 * 60 * 60 * 1000);
    if (!limit.allowed) return fail("You can ask 3 times a day. Please try again tomorrow.", 429);

    // The voice note is saved first, so the admin never finds a request without one.
    await saveAudio(nativeProofPath(userId), Buffer.from(await audio.file.arrayBuffer()));
    const waiting = { status: "waiting", message: null, createdAt: new Date(), reviewedAt: null };
    await prisma.nativeSpeakerRequest.upsert({ where: { userId }, create: { userId, ...waiting }, update: waiting, select: { userId: true } });
  } catch (error) {
    console.error("[native-speaker] could not save request:", error);
    return fail("Your request could not be sent. Please try again.", 500);
  }
  revalidatePath("/me", "layout");
  revalidatePath("/admin", "layout");
  return Response.json({ ok: true });
}
