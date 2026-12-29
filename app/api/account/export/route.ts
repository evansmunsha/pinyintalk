import { auth } from "@/lib/auth";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { readMyData } from "@/lib/my-data";

// "For developers: the raw file". The same data as the readable page, as JSON. Only the person's own data, never the password.
export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return Response.json({ error: "Please sign in." }, { status: 401 });
  // This reads many tables, so it is limited to 5 times a day.
  const limit = await rateLimitTake(`export:${userId}`, 5, 24 * 60 * 60 * 1000);
  if (!limit.allowed) return Response.json({ error: "You can download your data 5 times a day. Please try tomorrow." }, { status: 429 });
  const data = await readMyData(userId);
  if (!data) return Response.json({ error: "Your account could not be found." }, { status: 404 });
  return new Response(JSON.stringify({ downloadedAt: new Date(), ...data }, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="pinyin-talk-my-data.json"', "Cache-Control": "private, no-store" },
  });
}
