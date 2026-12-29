import { isMistakeReportAdmin } from "@/lib/admin";
import { auth } from "@/lib/auth";
import { nativeProofPath } from "@/lib/native-speaker";
import { readAudio } from "@/lib/storage";
import { wavResponse } from "@/lib/wav-response";

// Plays the voice note a person sent as proof for the Native speaker badge.
export async function GET(request: Request, { params }: { params: Promise<{ userId: string }> }) {
  const notFound = () => Response.json({ error: "Not found." }, { status: 404 });
  // Permission check: only the admin may listen. Everybody else gets "not found".
  const session = await auth();
  const viewerId = session?.user?.id;
  if (!viewerId || !(await isMistakeReportAdmin(viewerId))) return notFound();
  const { userId } = await params;
  if (!/^[\w-]{1,60}$/.test(userId)) return notFound();
  const data = await readAudio(nativeProofPath(userId)).catch(() => null);
  // "no-store" because a new request replaces the file at the same place.
  return data ? wavResponse(request, data, "private, no-store") : notFound();
}
