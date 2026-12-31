import { z } from "zod";
import { payingProblem, paymentPerson, paymentProblem, paymentsNotFound } from "@/lib/payment-gate";
import { canStart, startPaymentPage } from "@/lib/payments";
import { PAID_PLANS, PERIODS, PLUS_FOR_SALE } from "@/lib/plans";
import { getSiteUrl } from "@/lib/site";
import { customerOf, getPlan, plusOn } from "@/lib/subscriptions";

// Only these words are taken from the phone. The price is always looked up on the server.
const wanted = z.object({ plan: z.enum(PAID_PLANS), period: z.enum(PERIODS) });

// Opens the payment page of the payment company and gives its address.
export async function POST(request: Request) {
  const person = await paymentPerson();
  if ("problem" in person) return person.problem;
  const parsed = wanted.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return paymentProblem("Invalid plan.", 400);
  const { plan, period } = parsed.data;
  if (plan === "plus" && !(PLUS_FOR_SALE && (await plusOn()))) return paymentsNotFound();
  const problem = await payingProblem(person.userId);
  if (problem) return paymentProblem(problem, 403);
  if (!canStart(plan, period)) return paymentProblem("This part is not switched on yet. Please try again later.", 503);
  try {
    if ((await getPlan(person.userId)) !== "free") return paymentProblem("You already have a plan. Tap Manage in Settings to change it.", 409);
    const site = getSiteUrl();
    const url = await startPaymentPage({ userId: person.userId, plan, period, customerId: await customerOf(person.userId), thanksUrl: `${site}/plans/thanks`, stoppedUrl: `${site}/plans/not-finished` });
    return Response.json({ url });
  } catch (error) {
    console.error("[payments] could not open the payment page:", error instanceof Error ? error.message.slice(0, 120) : "unknown");
    return paymentProblem("The payment page could not open. You paid nothing. Please try again.", 502);
  }
}
