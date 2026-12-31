import "server-only";
import { NextResponse } from "next/server";
import { isMistakeReportAdmin } from "@/lib/admin";
import { auth } from "@/lib/auth";
import { communityProblem } from "@/lib/community-gate";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { getEmailStatus } from "@/lib/email-check";
import { GATE } from "@/lib/gate";
import { paymentMode } from "@/lib/payments";
import { plansOn } from "@/lib/subscriptions";

export const paymentsNotFound = () => NextResponse.json({ error: "Not found." }, { status: 404 });
export const paymentProblem = (error: string, status: number) => NextResponse.json({ error }, { status });

// The same checks before the payment page and before the manage page. While plans are off both answer "not found" to everybody.
// Only the admin may open a test payment then, with a test key, to try everything before the switch goes on.
export async function paymentPerson(): Promise<{ userId: string } | { problem: Response }> {
  const [userId, on] = await Promise.all([auth().then((session) => session?.user?.id ?? null), plansOn()]);
  if (!on && !(userId && paymentMode() === "test" && (await isMistakeReportAdmin(userId)))) return { problem: paymentsNotFound() };
  if (!userId) return { problem: paymentProblem("Please sign in.", 401) };
  const limit = await rateLimitTake(`payments:${userId}`, 10, 600_000);
  if (!limit.allowed) return { problem: paymentProblem("Too many tries. Please wait a few minutes.", 429) };
  return { userId };
}

/** Before somebody pays: 18 or older, not blocked, and a confirmed email. */
export async function payingProblem(userId: string): Promise<string | null> {
  return (await communityProblem(userId)) ?? ((await getEmailStatus(userId)) === "unchecked" && !(await isMistakeReportAdmin(userId)) ? GATE.email.en : null);
}
