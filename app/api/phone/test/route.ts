import { z } from "zod";
import { auth } from "@/lib/auth";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { phoneAlertKey, sendTestAlert } from "@/lib/phone-alerts";

// "Send test" under Settings, Notifications.
export async function POST(request: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return Response.json({ error: "Please sign in." }, { status: 401 });
  const body = z.object({ endpoint: z.string().max(1000) }).safeParse(await request.json().catch(() => null));
  if (!body.success || !(await phoneAlertKey())) return Response.json({ error: "Phone alerts are not switched on yet." }, { status: 400 });
  if (!(await rateLimitTake(`phone-test:${userId}`, 10, 86_400_000)).allowed) return Response.json({ error: "Too many tries. Please try again tomorrow." }, { status: 429 });
  const sent = await sendTestAlert(userId, body.data.endpoint);
  return sent ? Response.json({ ok: true }) : Response.json({ error: "The test alert could not be sent. Switch phone alerts off and on again." }, { status: 502 });
}
