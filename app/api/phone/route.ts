import { z } from "zod";
import { auth } from "@/lib/auth";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { isPushAddress, phoneAlertKey, removePhones, savePhone } from "@/lib/phone-alerts";

const endpoint = z.string().max(1000).refine(isPushAddress);
const phoneSchema = z.object({ endpoint, p256dh: z.string().min(20).max(200), auth: z.string().min(10).max(100) });

// Switches phone alerts on for this phone. The browser asked the person first.
export async function POST(request: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return Response.json({ error: "Please sign in." }, { status: 401 });
  const phone = phoneSchema.safeParse(await request.json().catch(() => null));
  if (!phone.success) return Response.json({ error: "This browser cannot get phone alerts." }, { status: 400 });
  if (!(await phoneAlertKey())) return Response.json({ error: "Phone alerts are not switched on yet." }, { status: 503 });
  if (!(await rateLimitTake(`phone-save:${userId}`, 60, 86_400_000)).allowed) return Response.json({ error: "Too many tries. Please try again tomorrow." }, { status: 429 });
  await savePhone(userId, phone.data);
  return Response.json({ ok: true });
}

// Switches them off for this phone. Also used when a person signs out.
export async function DELETE(request: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return Response.json({ error: "Please sign in." }, { status: 401 });
  const body = z.object({ endpoint: z.string().max(1000) }).safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "This did not work. Please try again." }, { status: 400 });
  await removePhones(userId, body.data.endpoint);
  return Response.json({ ok: true });
}
