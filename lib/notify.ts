import "server-only";
import { after } from "next/server";
import { LIMITS } from "@/lib/config";
import { ifReady, isMissingTable } from "@/lib/new-tables";
import { timeAgoLabel } from "@/lib/dates";
import { likedThing, noticeLabel, noticeLink, type NoticeItem, type NoticeKind } from "@/lib/notification-kinds";
import { alertPhones } from "@/lib/phone-alerts";
import prisma from "@/lib/prisma";
import { clearLines, inBell } from "@/lib/warnings";
import type { NotificationType } from "@/generated/prisma/client";

type Notice = {
  userId: string;
  type: NotificationType;
  message: string;
  link: string;
  /** The switch in Settings that can stop it. Without a kind it always arrives, for example a message from the admin. */
  kind?: NoticeKind;
  /** Notifications with the same key are kept in one line, for example all likes on one post. */
  key?: string;
  /** How many things are in that one line. */
  count?: number;
  teacherApplicationId?: string;
  /** Likes: who did it just now. Then every like is a phone alert, also while the line is still unread. */
  liker?: string;
};

// Which of these people switched off one of these kinds. Nobody, before the database push.
export async function mutedPeople(userIds: string[], kinds: string[]): Promise<Set<string>> {
  const rows = await ifReady(() => prisma.notificationMute.findMany({ where: { userId: { in: userIds }, kind: { in: kinds } }, select: { userId: true } }), []);
  return new Set(rows.map((row) => row.userId));
}

// Puts one message in a person's notification list (the bell at the top of every page), and sends it to their phone
// when they switched phone alerts on.
// A failed notification never stops the thing that caused it, so errors are only logged.
export async function notify({ userId, type, message, link, kind, key, count, teacherApplicationId, liker }: Notice): Promise<void> {
  try {
    if (kind && (await mutedPeople([userId], [kind])).has(userId)) return;
    if (!key) {
      await prisma.notification.create({ data: { userId, type, message, link, teacherApplicationId }, select: { id: true } });
      alertPhones([userId], { type, message, link });
      return;
    }
    // One line for each key: the old line gets the new words, moves to the top and is unread again.
    const old = await prisma.notification.findFirst({ where: { userId, groupKey: key }, select: { id: true, readAt: true } });
    const fresh = { message, link, groupCount: count ?? null, readAt: null, createdAt: new Date() };
    if (old) await prisma.notification.update({ where: { id: old.id }, data: fresh, select: { id: true } });
    else await prisma.notification.create({ data: { userId, type, groupKey: key, ...fresh }, select: { id: true } });
    // One alert for each line until the person has read it. So ten likes on one post are one alert.
    if (liker || !old || old.readAt) alertPhones([userId], { type, message, link, key, count, liker });
  } catch (error) {
    // Before the database push the new kinds of notifications do not exist. Then nothing is sent.
    if (isMissingTable(error)) return;
    console.error("[notify] could not save notification:", error instanceof Error ? error.name : "unknown");
  }
}

// The same message for many people at once, for example a new post. Call it only with people who want to hear about it.
export async function notifyMany(userIds: string[], notice: { type: NotificationType; message: string; link: string }): Promise<void> {
  if (userIds.length === 0) return;
  await prisma.notification.createMany({ data: userIds.map((userId) => ({ userId, ...notice })) });
  alertPhones(userIds, notice);
}

// Takes a line away again, for example when somebody cancels a follow request.
export async function removeNotice(userId: string, key: string): Promise<void> {
  try {
    await ifReady(() => prisma.notification.deleteMany({ where: { userId, groupKey: key } }), null);
  } catch (error) {
    console.error("[notify] could not remove notification:", error instanceof Error ? error.name : "unknown");
  }
}

// Notifications older than 30 days (lib/config.ts) are not shown and not counted.
const oldest = () => new Date(Date.now() - LIMITS.noticeDays * 86_400_000);

// The newest notifications of one person, ready to show in the bell or on the Notifications page.
// After the answer is sent, the old ones of this person are removed.
export async function listNotices(userId: string, take: number): Promise<NoticeItem[]> {
  const rows = await ifReady(
    () => prisma.notification.findMany({ where: { userId, createdAt: { gte: oldest() }, ...inBell }, orderBy: { createdAt: "desc" }, take, select: { id: true, type: true, message: true, link: true, readAt: true, createdAt: true, groupKey: true, groupCount: true } }),
    [],
  );
  after(() => clearLines({ userId, createdAt: { lt: oldest() } }).catch((error) => console.error("[notify] could not remove old notifications:", error instanceof Error ? error.name : "unknown")));
  return rows.map((row) => ({ id: row.id, label: noticeLabel(row.type, row.message), time: timeAgoLabel(row.createdAt), href: noticeLink(row.link), unread: !row.readAt, likes: ((row.groupCount ?? 1) > 3 && likedThing(row.groupKey)) || undefined }));
}

// How many lines are still unread. All likes on one post are one line, so they count as one.
export async function unreadCount(userId: string): Promise<number> {
  return ifReady(() => prisma.notification.count({ where: { userId, readAt: null, createdAt: { gte: oldest() }, ...inBell } }), 0);
}

// Takes one line, or all lines, out of the list of this person. Only the notifications go away, nothing they talk about.
// A warning from the admin leaves the bell too, but it stays under Settings, Account and security.
export async function clearNotices(userId: string, id?: string): Promise<void> {
  await clearLines({ userId, ...(id ? { id } : {}) });
}
