import "server-only";
import { after } from "next/server";
import { sendNotification } from "web-push";
import { isSwitchOn } from "@/lib/app-settings";
import { LIMITS } from "@/lib/config";
import { rateLimitAllows, rateLimitTake } from "@/lib/db-rate-limit";
import { ifReady } from "@/lib/new-tables";
import { alertWords } from "@/lib/notification-kinds";
import prisma from "@/lib/prisma";
import type { NotificationType } from "@/generated/prisma/client";

// Phone alerts: a message on the phone, also when the app is closed. They are sent for the same things as the bell.
// Settings: NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT. Without them nothing is shown and nothing is sent.

const DAY = 86_400_000;
const ALERTS_A_DAY = 15;
const PHONES_FOR_ONE_PERSON = 10;
// How many alerts go out at the same moment.
const AT_ONCE = 20;

type Phone = { endpoint: string; p256dh: string; auth: string };
type Alert = { body: string; url: string; /** A newer alert with the same tag takes the place of the old one on the phone. */ tag: string; /** True: the words on the phone change without a new sound. */ quiet?: boolean };

function keys() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.VAPID_SUBJECT?.trim();
  return publicKey && privateKey && subject ? { publicKey, privateKey, subject } : null;
}

// The public key for the browser, or null when phone alerts are not set up, or the admin switched them off.
export async function phoneAlertKey(): Promise<string | null> {
  const found = keys();
  if (!found || !(await isSwitchOn("phoneAlerts"))) return null;
  // Before the database push there is no table for phones.
  return (await ifReady(() => prisma.pushPhone.count({ where: { userId: "" } }), null)) === null ? null : found.publicKey;
}

// Only the push services of the known browsers. Otherwise a person could make our server call any address.
export function isPushAddress(endpoint: string): boolean {
  try {
    const { protocol, hostname, port } = new URL(endpoint);
    return protocol === "https:" && !port && /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)$/.test(hostname);
  } catch {
    return false;
  }
}

// Saves a phone for the signed in person. When another person used this phone before, it now belongs to this person.
export async function savePhone(userId: string, phone: Phone): Promise<void> {
  await prisma.pushPhone.upsert({
    where: { endpoint: phone.endpoint },
    create: { userId, ...phone },
    update: { userId, p256dh: phone.p256dh, auth: phone.auth },
    select: { id: true },
  });
  const old = await prisma.pushPhone.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, skip: PHONES_FOR_ONE_PERSON, select: { id: true } });
  if (old.length) await prisma.pushPhone.deleteMany({ where: { id: { in: old.map((item) => item.id) } } });
}

// Forgets one phone, or all phones of a person (after a new password).
export async function removePhones(userId: string, endpoint?: string): Promise<void> {
  await ifReady(() => prisma.pushPhone.deleteMany({ where: { userId, ...(endpoint ? { endpoint } : {}) } }), null);
}

// Sends one alert to one phone. It never throws. A phone that does not exist any more is removed.
async function sendTo(phone: Phone, alert: Alert): Promise<boolean> {
  const found = keys();
  if (!found) return false;
  try {
    await sendNotification(
      { endpoint: phone.endpoint, keys: { p256dh: phone.p256dh, auth: phone.auth } },
      JSON.stringify({ title: "Pinyin Talk", ...alert }),
      { vapidDetails: found, TTL: DAY / 1000, timeout: 5000, urgency: "normal" },
    );
    await prisma.pushPhone.updateMany({ where: { endpoint: phone.endpoint, OR: [{ lastWorkedAt: null }, { lastWorkedAt: { lt: new Date(Date.now() - DAY) } }] }, data: { lastWorkedAt: new Date() } });
    return true;
  } catch (error) {
    const status = error && typeof error === "object" && "statusCode" in error ? Number(error.statusCode) : 0;
    if (status === 404 || status === 410) await prisma.pushPhone.deleteMany({ where: { endpoint: phone.endpoint } }).catch(() => undefined);
    else console.error("[phone alerts] could not send:", status || (error instanceof Error ? error.message : "unknown"));
    return false;
  }
}

// The test alert from Settings. It goes only to the phone that asked.
export async function sendTestAlert(userId: string, endpoint: string): Promise<boolean> {
  const phone = await prisma.pushPhone.findFirst({ where: { userId, endpoint }, select: { endpoint: true, p256dh: true, auth: true } });
  return phone ? sendTo(phone, { body: "Chénggōng le! · Phone alerts work.", url: "/me/settings/notifications", tag: "test" }) : false;
}

async function sendAlerts(userIds: string[], alert: Alert): Promise<void> {
  try {
    if (!(await phoneAlertKey())) return;
    const phones = await prisma.pushPhone.findMany({ where: { userId: { in: userIds }, user: { OR: [{ accountState: null }, { accountState: { suspendedAt: null } }] } }, select: { userId: true, endpoint: true, p256dh: true, auth: true } });
    // Nobody gets more than 15 alerts a day. The bell still shows everything.
    const allowed = new Set<string>();
    for (const userId of new Set(phones.map((phone) => phone.userId))) {
      const day = `phone-alert:${userId}`;
      // New words for an alert that is on the phone already are not counted.
      if (alert.quiet ? await rateLimitAllows(day, ALERTS_A_DAY) : (await rateLimitTake(day, ALERTS_A_DAY, DAY)).allowed) allowed.add(userId);
    }
    const list = phones.filter((phone) => allowed.has(phone.userId));
    for (let i = 0; i < list.length; i += AT_ONCE) await Promise.all(list.slice(i, i + AT_ONCE).map((phone) => sendTo(phone, alert)));
  } catch (error) {
    console.error("[phone alerts] could not send:", error instanceof Error ? error.message : "unknown");
  }
}

// Sends the alert after the page has answered, so nothing gets slower and nothing can break.
// lib/notify.ts calls it, and only for people who did not switch this kind of notification off.
export function alertPhones(userIds: string[], notice: { type: NotificationType; message: string; link: string; key?: string; count?: number; liker?: string }): void {
  if (userIds.length === 0 || !keys()) return;
  const alert: Alert = { body: alertWords(notice.type, notice.message), url: notice.link, tag: notice.key ?? `${notice.type}:${notice.link}` };
  const send = async () => {
    if (notice.liker && notice.key) {
      // Every like is an alert. The third like for the same thing within ten minutes makes one alert of them: "Ann and 4 others liked your post".
      // After that only the number in this alert changes, without a new sound, so a popular post does not flood the phone.
      const window = `like-alert:${userIds[0]}:${notice.key}`;
      const minutes = LIMITS.likeMergeMinutes * 60_000;
      try {
        const few = (await rateLimitTake(window, LIMITS.likesToMerge - 1, minutes)).allowed;
        const count = notice.count ?? 1;
        if (!few && count > 2) alert.body = alertWords(notice.type, `${notice.liker} and ${count - 1} others liked your ${notice.message.split(" ").at(-1)}`);
        if (!few) alert.quiet = !(await rateLimitTake(`${window}:merged`, 1, minutes)).allowed;
      } catch {
        return;
      }
    }
    await sendAlerts(userIds, alert);
  };
  try {
    after(send);
  } catch {
    // Outside a page or an action "after" does not exist. Then it is sent now.
    void send();
  }
}
