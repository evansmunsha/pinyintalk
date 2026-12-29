import { z } from "zod";
import { auth } from "@/lib/auth";
import { clearNotices, listNotices, unreadCount } from "@/lib/notify";
import { phoneAlertKey } from "@/lib/phone-alerts";
import prisma from "@/lib/prisma";
import { mayShowCard } from "@/lib/seen-cards";

// The bell in the top bar uses this. Every query looks only at the signed in person's own notifications.
const BELL_ITEMS = 20;
const NO_STORE = { "Cache-Control": "private, no-store" };

// True when the small line about phone alerts may show in the bell: it was never closed, and no phone gets alerts yet.
async function mayOfferAlerts(userId: string): Promise<boolean> {
  if (!(await phoneAlertKey()) || !(await mayShowCard(userId, "phone-alerts"))) return false;
  return (await prisma.pushPhone.count({ where: { userId } })) === 0;
}

// Gives the number of unread notifications. Without ?count=1 it also gives the newest twenty.
export async function GET(request: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return Response.json({ error: "Please sign in." }, { status: 401 });
  const onlyCount = new URL(request.url).searchParams.has("count");
  const [unread, items, offerAlerts] = await Promise.all([unreadCount(userId), onlyCount ? null : listNotices(userId, BELL_ITEMS), onlyCount ? false : mayOfferAlerts(userId)]);
  return Response.json(items ? { unread, items, offerAlerts } : { unread }, { headers: NO_STORE });
}

const bodySchema = z.union([z.object({ id: z.string().min(1).max(60) }), z.object({ all: z.literal(true) })]);

// Marks one notification, or all of them, as read.
export async function POST(request: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return Response.json({ error: "Please sign in." }, { status: 401 });
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "This did not work. Please try again." }, { status: 400 });
  await prisma.notification.updateMany({ where: { userId, readAt: null, ...("id" in body.data ? { id: body.data.id } : {}) }, data: { readAt: new Date() } });
  return Response.json({ ok: true }, { headers: NO_STORE });
}

// Takes one notification, or all of them, out of the person's own list. Posts, comments and messages are never touched.
export async function DELETE(request: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return Response.json({ error: "Please sign in." }, { status: 401 });
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "This did not work. Please try again." }, { status: 400 });
  await clearNotices(userId, "id" in body.data ? body.data.id : undefined);
  return Response.json({ ok: true }, { headers: NO_STORE });
}
