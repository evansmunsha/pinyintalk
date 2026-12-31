import { paymentProblem, paymentsNotFound } from "@/lib/payment-gate";
import { canReadEvents, readEvent } from "@/lib/payments";
import { plansOn, takeEvent } from "@/lib/subscriptions";

const MAX_LETTERS = 500_000;

// The payment company tells the app here what happened: paid, late, cancelled, ended. Nobody is signed in, so the signature is the check.
// A real event is taken also while the switch is off. Else somebody who paid before would keep a wrong plan. Everybody else gets "not found" then.
export async function POST(request: Request) {
  if (!canReadEvents() || Number(request.headers.get("content-length") ?? 0) > MAX_LETTERS) return paymentsNotFound();
  const body = await request.text();
  const event = body.length <= MAX_LETTERS ? readEvent(body, request.headers) : null;
  if (!event) return (await plansOn()) ? paymentProblem("Invalid event.", 400) : paymentsNotFound();
  try {
    await takeEvent(event);
    return Response.json({ received: true });
  } catch (error) {
    // Nothing was saved. The company sends the event again later.
    console.error("[payments] an event could not be saved:", error instanceof Error ? error.message.slice(0, 120) : "unknown");
    return paymentProblem("Please send it again.", 500);
  }
}
