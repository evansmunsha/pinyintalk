import "server-only";
import { lockedIds } from "@/lib/age-lock";
import { isMistakeReportAdmin } from "@/lib/admin";
import { isPlansPage, livePage, type LiveAnswer } from "@/lib/live-rules";
import { ifReady } from "@/lib/new-tables";
import { unreadCount } from "@/lib/notify";
import { paymentMode } from "@/lib/payments";
import prisma from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { plansOn } from "@/lib/subscriptions";

// Small stamps for the live check. A stamp is a short text of counts and times. When it is different from the last one,
// something changed. It only reads. A table or column that is not in the database yet always gives the same stamp: nothing changed.

const stamp = (query: Prisma.Sql) => ifReady(async () => (await prisma.$queryRaw<Array<{ stamp: string }>>(query))[0]?.stamp ?? "", "-");

// What is the same for everybody is remembered for a moment, so many open pages do not ask the database the same thing.
const REMEMBER_MS = 2000;
const memory = new Map<string, { at: number; value: Promise<unknown> }>();
function shared<T>(name: string, read: () => Promise<T>): Promise<T> {
  const known = memory.get(name);
  if (known && Date.now() - known.at < REMEMBER_MS) return known.value as Promise<T>;
  const value = read();
  memory.set(name, { at: Date.now(), value });
  // A problem is not remembered.
  value.catch(() => { if (memory.get(name)?.value === value) memory.delete(name); });
  return value;
}

// Everything the admin can switch: the settings, the announcement, the welcome videos and the corrected labels.
const settingsStamp = () => shared("settings", async () => (await Promise.all([
  stamp(Prisma.sql`SELECT concat(count(*), '|', max("updatedAt")) AS "stamp" FROM "AppSetting"`),
  stamp(Prisma.sql`SELECT concat(count(*), '|', max("createdAt")) AS "stamp" FROM "Announcement" WHERE "active"`),
  stamp(Prisma.sql`SELECT md5(coalesce(string_agg("id", ',' ORDER BY "id"), '')) AS "stamp" FROM "WelcomeVideo" WHERE "shown"`),
  stamp(Prisma.sql`SELECT concat(count(*), '|', max("updatedAt")) AS "stamp" FROM "LabelOverride"`),
])).join("~"));

// Posts, replies and videos: the newest ones, and how many there are. So a new one and a removed or hidden one both change it.
const communityStamp = () => shared("community", async () => (await Promise.all([
  stamp(Prisma.sql`SELECT concat(
    (SELECT concat(count(*), '|', max("createdAt")) FROM "CommunityQuestion"), '|',
    (SELECT concat(count(*), '|', max("createdAt")) FROM "TeacherResponse"), '|',
    (SELECT count(*) FROM "CommunityVoiceFeedback")) AS "stamp"`),
  stamp(Prisma.sql`SELECT concat(count(*), '|', max("createdAt"), '|', count(*) FILTER (WHERE "hidden")) AS "stamp" FROM "TeachingVideo"`),
  stamp(Prisma.sql`SELECT concat(count(*) FILTER (WHERE NOT "inCommunity"), '|', count(*) FILTER (WHERE "hiddenFromCommunity")) AS "stamp" FROM "TeachingVideoExtra"`),
  stamp(Prisma.sql`SELECT concat(count(*), '|', max("createdAt")) AS "stamp" FROM "TeachingVideoComment"`),
  // A quiz that is shown on the public page or taken away from it, and a pinned post.
  stamp(Prisma.sql`SELECT md5(coalesce(string_agg("questionId", ',' ORDER BY "questionId"), '')) AS "stamp" FROM "Quiz" WHERE "shared"`),
  stamp(Prisma.sql`SELECT concat(count("pinnedAt"), '|', max("pinnedAt")) AS "stamp" FROM "PostExtra"`),
  stamp(Prisma.sql`SELECT count("suspendedAt")::text AS "stamp" FROM "AccountState"`),
  // What people with a locked account wrote is not shown.
  lockedIds().then((ids) => String(ids.length)),
])).join("~"));

// Messages, invitations and blocks. A deleted message stays as an empty line, so the empty ones are counted too.
const messagesStamp = (messages: Prisma.Sql, invitations: Prisma.Sql, blocks: Prisma.Sql) => stamp(Prisma.sql`SELECT concat(
  (SELECT concat(count(*), '|', max("createdAt"), '|', count(*) FILTER (WHERE "text" = '' AND "voiceNoteUrl" IS NULL)) FROM "DirectMessage" WHERE ${messages}), '|',
  (SELECT concat(count(*), '|', max("updatedAt")) FROM "DirectMessageInvitation" WHERE ${invitations}), '|',
  (SELECT count(*) FROM "UserBlock" WHERE ${blocks})) AS "stamp"`);

const between = (me: string, other: string, from: string, to: string) => {
  const [a, b] = [Prisma.raw(`"${from}"`), Prisma.raw(`"${to}"`)];
  return Prisma.sql`((${a} = ${me} AND ${b} = ${other}) OR (${a} = ${other} AND ${b} = ${me}))`;
};

async function pageStamp(me: string, path: string, unread: number, messages: number): Promise<string> {
  const page = livePage(path);
  switch (page.kind) {
    case "chat":
      return messagesStamp(between(me, page.otherId, "senderId", "recipientId"), between(me, page.otherId, "senderId", "recipientId"), between(me, page.otherId, "blockerId", "blockedId"));
    case "messages":
      return `${messages}~${await messagesStamp(Prisma.sql`("senderId" = ${me} OR "recipientId" = ${me})`, Prisma.sql`("senderId" = ${me} OR "recipientId" = ${me})`, Prisma.sql`("blockerId" = ${me} OR "blockedId" = ${me})`)}`;
    case "community":
      return communityStamp();
    case "plans":
      return stamp(Prisma.sql`SELECT concat(count(*), '|', max("updatedAt")) AS "stamp" FROM "Subscription" WHERE "userId" = ${me}`);
    case "history":
      return (await Promise.all([
        stamp(Prisma.sql`SELECT concat(count(*), '|', max("updatedAt")) AS "stamp" FROM "Conversation" WHERE "userId" = ${me}`),
        stamp(Prisma.sql`SELECT concat(count(*), '|', max("createdAt")) AS "stamp" FROM "SayItEntry" WHERE "userId" = ${me}`),
      ])).join("~");
    // These pages show the number of new notifications, or the list.
    case "me":
      return String(unread);
    default:
      return "";
  }
}

/** The whole small answer for one person on one page. */
export async function liveAnswer(me: string, path: string): Promise<LiveAnswer> {
  const [settings, on, unread, messages, invitations] = await Promise.all([
    settingsStamp(),
    shared("plans", plansOn),
    unreadCount(me),
    prisma.directMessage.count({ where: { recipientId: me, readAt: null } }),
    // The number on the Community button of the menu, on every page.
    prisma.directMessageInvitation.count({ where: { recipientId: me, status: "pending" } }),
  ]);
  // The admin may stay on the plans page with a test key while plans are off, like in lib/plans-page.ts.
  const plans = on || (isPlansPage(path) && paymentMode() === "test" && (await isMistakeReportAdmin(me)));
  return { settings, plans, unread, messages, page: `${invitations}~${await pageStamp(me, path, unread, messages)}` };
}
