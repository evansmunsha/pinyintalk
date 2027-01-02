import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { wasActive } from "@/lib/active-mark";
import { lockedIds } from "@/lib/age-lock";
import { dayKey } from "@/lib/app-day";
import { getBlockedIds } from "@/lib/community-access";
import { FOLLOW_EMAIL_DAILY_LIMIT } from "@/lib/config";
import { rateLimitAllows, rateLimitClear, rateLimitGiveBack, rateLimitTake } from "@/lib/db-rate-limit";
import { emailsReady, sendFollowEmail } from "@/lib/email";
import { followEmailWords } from "@/lib/email-layout";
import { ifReady } from "@/lib/new-tables";
import { FOLLOW_EMAIL_KIND } from "@/lib/notification-kinds";
import prisma from "@/lib/prisma";
import { hidePicture, privacyFor } from "@/lib/privacy";
import { notPublicPeople } from "@/lib/profile-visibility";
import { getSiteUrl } from "@/lib/site";

// The email "somebody followed you". The rules:
// - Only to a confirmed email, only while the switch is on, and only when the person did not use the app in the last 60 minutes.
// - One email for each pair of people, ever. The table FollowEmail remembers the pairs.
// - One email in 24 hours for one person. More followers in that time wait, and come together in the next email
//   ("Ama and 2 others followed you"). The next follow or the daily job (app/api/cron/age-locks) sends it.
// - FOLLOW_EMAIL_DAILY_LIMIT emails a day for everybody together. After that the emails of that day are left out.
// The table is new, so it is read in plain SQL. While it is not in the database, no email is sent and no switch shows.

const DAY = 86_400_000;
// A follower who waits longer than this is old news and is left out.
const WAIT_DAYS = 4;
// How many people the daily job looks at.
const PEOPLE_A_RUN = 60;

const personKey = (userId: string) => `follow-email:person:${userId}`;

// ---------- The link "Turn these emails off" ----------

// A signature only this server can make. It works for one person and one thing: these emails. It never signs anybody in.
function offSignature(userId: string): string | null {
  const secret = process.env.NEXTAUTH_SECRET?.trim() || process.env.AUTH_SECRET?.trim();
  return secret ? createHmac("sha256", secret).update(`follow-email-off:${userId}`).digest("base64url") : null;
}

export function isOffLink(userId: string, signature: string): boolean {
  const right = offSignature(userId);
  if (!right) return false;
  const [a, b] = [Buffer.from(right), Buffer.from(signature)];
  return a.length === b.length && timingSafeEqual(a, b);
}

// ---------- The switch ----------

// It is kept with the other switches for notifications: a row means off, no row means on.
export async function setFollowEmail(userId: string, on: boolean): Promise<void> {
  if (on) await prisma.notificationMute.deleteMany({ where: { userId, kind: FOLLOW_EMAIL_KIND } });
  else await prisma.notificationMute.createMany({ data: [{ userId, kind: FOLLOW_EMAIL_KIND }], skipDuplicates: true });
}

// Null while this part is off: the table is not there yet, or emails are not set up. Then the switch does not show.
export async function followEmailSwitch(userId: string): Promise<{ confirmed: boolean; on: boolean } | null> {
  if (!emailsReady()) return null;
  return ifReady(async () => {
    await prisma.$queryRaw`SELECT 1 FROM "FollowEmail" LIMIT 1`;
    const [person, off] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { email: true, emailVerification: { select: { email: true } } } }),
      prisma.notificationMute.findUnique({ where: { userId_kind: { userId, kind: FOLLOW_EMAIL_KIND } }, select: { kind: true } }),
    ]);
    const confirmed = Boolean(person && person.emailVerification?.email === person.email);
    return { confirmed, on: confirmed && !off };
  }, null);
}

// ---------- Sending ----------

// The address of a person who may get this email now, or null.
async function addressOf(userId: string): Promise<string | null> {
  const [person, choice, locked, active] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { email: true, accountState: { select: { suspendedAt: true } } } }),
    followEmailSwitch(userId),
    lockedIds(),
    wasActive(userId),
  ]);
  if (!person || !choice?.on || active || person.accountState?.suspendedAt || locked.includes(userId)) return null;
  return person.email;
}

// Which of these people still follow, and may be named in an email to this person. The first follower is first.
async function shownFollowers(userId: string, ids: string[]) {
  const [blocked, locked] = await Promise.all([getBlockedIds(userId), lockedIds()]);
  const hidden = [...blocked, ...locked];
  const follows = await prisma.follow.findMany({
    where: { followingId: userId, followerId: { in: ids.filter((id) => !hidden.includes(id)) } },
    select: { follower: { select: { id: true, name: true, profileImageUrl: true, accountState: { select: { suspendedAt: true } } } } },
  });
  const people = follows.map((follow) => follow.follower).filter((person) => !person.accountState?.suspendedAt);
  return people.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
}

// Sends one email about everybody who waits for this person. True when it was sent.
async function sendWaiting(userId: string): Promise<boolean> {
  if (!(await rateLimitAllows(personKey(userId), 1))) return false;
  const email = await addressOf(userId);
  if (!email) return false;
  const waiting = await prisma.$queryRaw<Array<{ followerId: string }>>`
    SELECT "followerId" FROM "FollowEmail"
    WHERE "followedId" = ${userId} AND "sentAt" IS NULL AND "createdAt" > ${new Date(Date.now() - WAIT_DAYS * DAY)}
    ORDER BY "createdAt" ASC LIMIT 200`;
  const people = await shownFollowers(userId, waiting.map((row) => row.followerId));
  const signature = offSignature(userId);
  if (people.length === 0 || !signature) return false;

  // Two follows at the same moment: only one of them gets this place.
  if (!(await rateLimitTake(personKey(userId), 1, DAY)).allowed) return false;
  const dayBudget = `follow-email:day:${dayKey()}`;
  const ids = people.map((person) => person.id);
  if (!(await rateLimitTake(dayBudget, FOLLOW_EMAIL_DAILY_LIMIT, 2 * DAY)).allowed) {
    // The emails of today are used up. This one is left out, and the next new follower can still cause one.
    await rateLimitClear(personKey(userId));
    await prisma.$executeRaw`DELETE FROM "FollowEmail" WHERE "followedId" = ${userId} AND "sentAt" IS NULL AND "followerId" = ANY(${ids})`;
    return false;
  }
  // Marked before the sending, so a problem in the middle can never send the same email two times.
  const sentAt = new Date();
  await prisma.$executeRaw`UPDATE "FollowEmail" SET "sentAt" = ${sentAt} WHERE "followedId" = ${userId} AND "followerId" = ANY(${ids})`;

  const [first, privacy, notPublic] = [people[0], await privacyFor(userId, [people[0].id]), await notPublicPeople([people[0].id])];
  const site = getSiteUrl();
  const words = followEmailWords({
    name: first.name,
    picture: hidePicture(privacy, first).profileImageUrl,
    others: people.length - 1,
    showName: !notPublic.has(first.id),
    off: `${site}/email-off?u=${encodeURIComponent(userId)}&t=${signature}`,
  });
  const sent = await sendFollowEmail(email, words, `${site}/people/${encodeURIComponent(first.id)}`);
  if (sent.ok) return true;
  // The email company said no. The people wait again, and the daily job tries one more time.
  await Promise.all([
    rateLimitClear(personKey(userId)),
    rateLimitGiveBack(dayBudget),
    prisma.$executeRaw`UPDATE "FollowEmail" SET "sentAt" = NULL WHERE "followedId" = ${userId} AND "followerId" = ANY(${ids})`,
  ]);
  return false;
}

// Called after a new follow is saved. It runs after the answer, and a problem here never reaches the person who follows.
export function tellAboutFollow(followerId: string, followedId: string): void {
  after(async () => {
    try {
      if (!(await addressOf(followedId)) || (await shownFollowers(followedId, [followerId])).length === 0) return;
      // One row for each pair, ever. Somebody who follows, stops and follows again causes nothing new.
      const added = await prisma.$executeRaw`
        INSERT INTO "FollowEmail" ("followerId", "followedId", "createdAt") VALUES (${followerId}, ${followedId}, ${new Date()})
        ON CONFLICT ("followerId", "followedId") DO NOTHING`;
      if (added) await sendWaiting(followedId);
    } catch (error) {
      console.error("[follow email] not sent:", error instanceof Error ? error.name : "unknown");
    }
  });
}

// The daily job: emails for people whose new followers waited. Gives the number of sent emails.
export async function sendWaitingFollowEmails(): Promise<number> {
  if (!emailsReady()) return 0;
  const people = await ifReady(() => prisma.$queryRaw<Array<{ followedId: string }>>`
    SELECT "followedId" FROM "FollowEmail" WHERE "sentAt" IS NULL AND "createdAt" > ${new Date(Date.now() - WAIT_DAYS * DAY)}
    GROUP BY "followedId" ORDER BY MIN("createdAt") ASC LIMIT ${PEOPLE_A_RUN}`, []);
  const until = Date.now() + 25_000;
  let sent = 0;
  for (const { followedId } of people) {
    if (Date.now() > until) break;
    if (await sendWaiting(followedId)) sent += 1;
  }
  return sent;
}
