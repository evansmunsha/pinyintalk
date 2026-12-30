import "server-only";
import { isMistakeReportAdmin } from "@/lib/admin";
import { auth } from "@/lib/auth";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { openableWelcomeVideo } from "@/lib/welcome-videos";

// The one permission check for the three routes of a welcome video. A visitor who is not signed in sees only the videos of the
// first page, and can open them 60 times an hour, so nobody can use up the internet of the store.
export async function openWelcomeVideo(request: Request, id: string, counts = false) {
  const viewerId = (await auth())?.user?.id;
  if (!viewerId && counts) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (!(await rateLimitTake(`welcome-video:${ip}`, 60, 3_600_000)).allowed) return null;
  }
  return openableWelcomeVideo(id, { signedIn: Boolean(viewerId), isAdmin: Boolean(viewerId) && (await isMistakeReportAdmin(viewerId!)) });
}

export const notFound = () => Response.json({ error: "Not found." }, { status: 404 });
