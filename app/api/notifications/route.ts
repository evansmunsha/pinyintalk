import { z } from "zod";
import { auth } from "@/lib/auth";
import { listNotices, unreadCount } from "@/lib/notify";
import prisma from "@/lib/prisma";

// The bell in the top bar uses this. Every query looks only at the signed in person's own notifications.
const BELL_ITEMS = 10;
const NO_STORE = { "Cache-Control": "private, no-store" };

// Gives the number of unread notifications. Without ?count=1 it also gives the newest ten.
export async function GET(request: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return Response.json({ error: "Please sign in." }, { status: 401 });
  const onlyCount = new URL(request.url).searchParams.has("count");
  const [unread, items] = await Promise.all([unreadCount(userId), onlyCount ? null : listNotices(userId, BELL_ITEMS)]);
  return Response.json(items ? { unread, items } : { unread }, { headers: NO_STORE });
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
