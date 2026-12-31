import { paymentPerson, paymentProblem } from "@/lib/payment-gate";
import { openManagePage } from "@/lib/payments";
import { getSiteUrl } from "@/lib/site";
import { customerOf } from "@/lib/subscriptions";

// Opens the page of the payment company where a person changes the card or cancels.
export async function POST() {
  const person = await paymentPerson();
  if ("problem" in person) return person.problem;
  try {
    const customerId = await customerOf(person.userId);
    if (!customerId) return paymentProblem("You have no paid plan.", 404);
    return Response.json({ url: await openManagePage(customerId, `${getSiteUrl()}/me/settings`) });
  } catch (error) {
    console.error("[payments] could not open the manage page:", error instanceof Error ? error.message.slice(0, 120) : "unknown");
    return paymentProblem("This page could not open. Please try again.", 502);
  }
}
