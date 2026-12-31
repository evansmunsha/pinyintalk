import "server-only";
import { randomUUID } from "node:crypto";
import { logAdmin } from "@/lib/admin-log-write";
import { isSwitchOn } from "@/lib/app-settings";
import { ifReady } from "@/lib/new-tables";
import { cancelSubscription, readSubscription, type PaymentEvent } from "@/lib/payments";
import { PAID_PLANS, PLANS, REMINDER_AFTER_DAYS, type MyPlanInfo, type PaidPlan, type Period, type PlanKey } from "@/lib/plans";
import prisma from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { mayShowCard } from "@/lib/seen-cards";

// Who has which plan. The tables Subscription and PaymentEvent are new and are read and written in plain SQL.
// Without them everybody is on Free and nothing else changes. When a plan ends, nothing a person made is ever deleted.

// A bill can be paid a little late. After this the plan counts as ended, also when no event came.
const GRACE_MS = 3 * 86_400_000;
const RUNNING = ["paid", "past_due", "cancelled"];

type Row = { id: string; userId: string; plan: string; period: string; status: string; customerId: string; subscriptionId: string; periodEnd: Date; cancelAtPeriodEnd: boolean };

// ---------- The two switches ----------

/** "Show plans and payments" in the Admin room. Off is the start, and a problem means off too. */
export const plansOn = (): Promise<boolean> => isSwitchOn("showPlans").catch(() => false);
/** "Show Plus" works only inside the first switch. */
export const plusOn = async (): Promise<boolean> => (await plansOn()) && (await isSwitchOn("showPlus").catch(() => false));

// ---------- The plan of a person ----------

const isRunning = (row: Row) =>
  RUNNING.includes(row.status) && (PAID_PLANS as readonly string[]).includes(row.plan) &&
  row.periodEnd.getTime() + (row.status === "cancelled" ? 0 : GRACE_MS) > Date.now();

async function rowsOf(userIds: string[]): Promise<Row[]> {
  if (userIds.length === 0) return [];
  return ifReady(() => prisma.$queryRaw<Row[]>`SELECT * FROM "Subscription" WHERE "userId" IN (${Prisma.join(userIds)}) ORDER BY "createdAt" DESC`, []);
}

const best = (rows: Row[]): Row | undefined => {
  const running = rows.filter(isRunning);
  return running.find((row) => row.plan === "plus") ?? running[0];
};

/** The one answer to "which plan has this person?". Any problem gives Free, so nobody is ever stopped by it. */
export async function getPlan(userId: string): Promise<PlanKey> {
  try {
    return (best(await rowsOf([userId]))?.plan as PaidPlan | undefined) ?? "free";
  } catch (error) {
    console.error("[plans] could not read a plan:", error instanceof Error ? error.name : "unknown");
    return "free";
  }
}

export const limitsOf = async (userId: string) => PLANS[await getPlan(userId)];

/** The plan as the person sees it in Settings. Null on Free, or while plans are switched off ("testing" is only for the admin). */
export async function myPlan(userId: string, testing = false): Promise<MyPlanInfo | null> {
  if (!testing && !(await plansOn())) return null;
  const row = await rowsOf([userId]).then(best).catch(() => undefined);
  return row ? { plan: row.plan as PaidPlan, period: row.period as Period, status: row.status as MyPlanInfo["status"], until: row.periodEnd.toISOString() } : null;
}

/** True when a gentle "See plans" may be shown to this person: plans are on, and the person is on Free. */
export const maySeePlans = async (userId: string): Promise<boolean> => (await plansOn()) && (await getPlan(userId)) === "free";

/** The small card on the home page: after some different days with Mei, once, and never for somebody who pays. */
export async function mayRemind(userId: string): Promise<boolean> {
  if (!(await maySeePlans(userId))) return false;
  const [days, open] = await Promise.all([prisma.meiUsage.count({ where: { userId } }), mayShowCard(userId, "plans-reminder")]);
  return days >= REMINDER_AFTER_DAYS && open;
}

/** Which of these people have a paid plan, for the badge beside a name. Empty while plans are off. */
export async function paidPlansOf(userIds: string[]): Promise<Map<string, PaidPlan>> {
  if (!(await plansOn())) return new Map();
  const rows = await rowsOf([...new Set(userIds)]).catch(() => []);
  return new Map(rows.map((row) => row.userId).flatMap((id) => {
    const row = best(rows.filter((one) => one.userId === id));
    return row ? [[id, row.plan as PaidPlan] as const] : [];
  }));
}

/** The number of this person at the payment company, when there is one. */
export async function customerOf(userId: string): Promise<string | null> {
  const rows = await rowsOf([userId]);
  return (best(rows) ?? rows[0])?.customerId ?? null;
}

// ---------- Events of the payment company ----------

// Saves the event id first. An event that was here already does nothing. Then the app asks the company how the subscription is now, so
// the order of the events does not matter. All of it is one step: after a problem nothing is saved, and the company sends the event again.
export async function takeEvent(event: PaymentEvent): Promise<void> {
  const notes: Array<[string, string]> = [];
  await prisma.$transaction(async (tx) => {
    const added = await tx.$executeRaw`INSERT INTO "PaymentEvent" ("id", "type", "createdAt") VALUES (${event.id}, ${event.type}, ${event.at}) ON CONFLICT ("id") DO NOTHING`;
    if (!added || !event.subscriptionId) return;
    // One event of the same subscription at a time.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${event.subscriptionId}))`;
    const now = await readSubscription(event.subscriptionId);
    if (!now.plan || !now.userId) return void notes.push(["Payment not understood", `${event.subscriptionId}: ${now.plan ? "no person" : "the price is not one of the prices in the settings"}`]);
    const saved = await tx.$executeRaw`
      INSERT INTO "Subscription" ("id", "userId", "plan", "period", "status", "customerId", "subscriptionId", "periodEnd", "cancelAtPeriodEnd", "createdAt", "updatedAt")
      SELECT ${randomUUID()}, u."id", ${now.plan}, ${now.period}, ${now.status}, ${now.customerId}, ${event.subscriptionId}, ${now.periodEnd}, ${now.cancelAtPeriodEnd}, NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC'
      FROM "User" u WHERE u."id" = ${now.userId}
      ON CONFLICT ("subscriptionId") DO UPDATE SET "plan" = EXCLUDED."plan", "period" = EXCLUDED."period", "status" = EXCLUDED."status", "customerId" = EXCLUDED."customerId",
        "periodEnd" = EXCLUDED."periodEnd", "cancelAtPeriodEnd" = EXCLUDED."cancelAtPeriodEnd", "updatedAt" = EXCLUDED."updatedAt"`;
    if (!saved) {
      if (now.status !== "ended") notes.push(["Payment without an account", `${event.subscriptionId}: the account is gone. Please cancel it at the payment company.`]);
      return;
    }
    const others = await tx.$queryRaw<Row[]>`SELECT * FROM "Subscription" WHERE "userId" = ${now.userId} AND "subscriptionId" <> ${event.subscriptionId}`;
    if (now.status === "paid" && others.some((row) => isRunning(row) && row.status !== "cancelled")) notes.push(["A person pays two times", `${event.subscriptionId}: please look at the payment company and cancel one.`]);
  }, { timeout: 20_000, maxWait: 10_000 });
  for (const [action, detail] of notes) await logAdmin(action, detail);
}

/** Before an account is deleted: stops what still runs, so nobody pays for an account that is gone. */
export async function stopPlansOf(userId: string): Promise<void> {
  let rows: Row[] = [];
  try {
    rows = (await rowsOf([userId])).filter((row) => row.status !== "ended");
  } catch (error) {
    console.error("[plans] could not read the plans of an account that is deleted:", error instanceof Error ? error.name : "unknown");
  }
  for (const row of rows) {
    try {
      await cancelSubscription(row.subscriptionId);
    } catch {
      await logAdmin("A plan could not be cancelled", `${row.subscriptionId}: the account was deleted. Please cancel it at the payment company.`);
    }
  }
}

// ---------- For the Admin room and "My data" ----------

export async function planCounts(): Promise<Record<PaidPlan, number> | null> {
  const rows = await ifReady(() => prisma.$queryRaw<Row[]>`SELECT * FROM "Subscription" WHERE "status" <> 'ended'`, null);
  if (!rows) return null;
  const people = (plan: PaidPlan) => new Set(rows.filter((row) => row.plan === plan && isRunning(row)).map((row) => row.userId)).size;
  return { supporter: people("supporter"), plus: people("plus") };
}

/** Only the kind and the time. No name, no email and no card is ever in this table. */
export const lastEvents = () => ifReady(() => prisma.$queryRaw<Array<{ id: string; type: string; createdAt: Date }>>`SELECT "id", "type", "createdAt" FROM "PaymentEvent" ORDER BY "createdAt" DESC LIMIT 20`, []);

export const plansForMyData = async (userId: string) =>
  (await rowsOf([userId])).map(({ plan, period, status, periodEnd, cancelAtPeriodEnd }) => ({ plan, period, status, periodEnd, cancelAtPeriodEnd }));
