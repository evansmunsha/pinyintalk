import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { PAID_PLANS, PERIODS, type PaidPlan, type Period } from "@/lib/plans";

// The payment company. Only this file knows which one it is, so another one can take its place later: keep the exported
// functions and write new insides. No package, only its web address. A card number never comes near the app: the person types it
// on the page of the company. A key is never printed and never sent to a phone.

const API = "https://api.stripe.com/v1";
// Fixed, so a change at the company never changes the answers here.
const API_VERSION = "2024-06-20";
const EVENT_MAX_AGE_SECONDS = 300;

const setting = (name: string) => process.env[name]?.trim() ?? "";
const secretKey = () => setting("STRIPE_SECRET_KEY");
const webhookSecret = () => setting("STRIPE_WEBHOOK_SECRET");
const priceName = (plan: PaidPlan, period: Period) => `STRIPE_PRICE_${plan.toUpperCase()}_${period.toUpperCase()}`;

/** The names of all settings of the payment company, and if they are filled in. Never a value. */
export const paymentSettings = () => [
  { name: "STRIPE_SECRET_KEY", set: Boolean(secretKey()), plan: null },
  { name: "STRIPE_WEBHOOK_SECRET", set: Boolean(webhookSecret()), plan: null },
  ...PAID_PLANS.flatMap((plan) => PERIODS.map((period) => ({ name: priceName(plan, period), set: Boolean(setting(priceName(plan, period))), plan }))),
];

/** "test": no real money moves. */
export const paymentMode = (): "off" | "test" | "live" => (!secretKey() ? "off" : /^(sk|rk)_test_/.test(secretKey()) ? "test" : "live");
export const canStart = (plan: PaidPlan, period: Period) => paymentMode() !== "off" && Boolean(webhookSecret()) && Boolean(setting(priceName(plan, period)));
export const canReadEvents = () => Boolean(secretKey() && webhookSecret());

class PaymentError extends Error {}

async function call<T>(method: "GET" | "POST" | "DELETE", path: string, fields?: Record<string, string>, onceKey?: string): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${secretKey()}`, "Stripe-Version": API_VERSION,
      ...(fields ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
      ...(onceKey ? { "Idempotency-Key": onceKey } : {}),
    },
    body: fields ? new URLSearchParams(fields) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    // Only the short code of the company, never its message: that can hold personal details.
    const problem = (await response.json().catch(() => null)) as { error?: { code?: string; type?: string } } | null;
    throw new PaymentError(`${response.status} ${problem?.error?.code ?? problem?.error?.type ?? "unknown"}`);
  }
  return (await response.json()) as T;
}

/** Opens a new payment page and gives its address. "customerId" is set when this person paid before. */
export async function startPaymentPage(input: { userId: string; plan: PaidPlan; period: Period; customerId: string | null; thanksUrl: string; stoppedUrl: string }): Promise<string> {
  const fields = (customerId: string | null): Record<string, string> => ({
    mode: "subscription",
    "line_items[0][price]": setting(priceName(input.plan, input.period)),
    "line_items[0][quantity]": "1",
    success_url: input.thanksUrl,
    cancel_url: input.stoppedUrl,
    client_reference_id: input.userId,
    // The only thing the company gets from the app is this id. The person writes the email and the card on its own page.
    "subscription_data[metadata][userId]": input.userId,
    ...(customerId ? { customer: customerId } : {}),
  });
  // Two quick taps give the same payment page, so nobody pays two times by accident.
  const once = (customerId: string | null) => ["pinyin-talk", input.userId, input.plan, input.period, customerId ?? "new", Math.floor(Date.now() / 600_000)].join("-");
  const open = (customerId: string | null) => call<{ url: string }>("POST", "/checkout/sessions", fields(customerId), once(customerId));
  try {
    return (await open(input.customerId)).url;
  } catch (error) {
    // A customer of the test time is not known in the real one. Then the person starts as new.
    if (input.customerId && error instanceof PaymentError && error.message.includes("resource_missing")) return (await open(null)).url;
    throw error;
  }
}

/** The page of the company where a person changes the card, sees bills or cancels. */
export async function openManagePage(customerId: string, returnUrl: string): Promise<string> {
  return (await call<{ url: string }>("POST", "/billing_portal/sessions", { customer: customerId, return_url: returnUrl })).url;
}

/** Stops a subscription now. Used when a person deletes the account. Stopping one that is stopped already is fine. */
export async function cancelSubscription(subscriptionId: string): Promise<void> {
  try {
    await call("DELETE", `/subscriptions/${encodeURIComponent(subscriptionId)}`);
  } catch (error) {
    if (!(error instanceof PaymentError && error.message.includes("resource_missing"))) throw error;
  }
}

export type PaymentEvent = { id: string; type: string; at: Date; /** Null: an event that changes no plan. */ subscriptionId: string | null };

const text = (value: unknown): string | null => (typeof value === "string" && value ? value : null);

/** Checks the signature and reads the event. Null when it is not from the company, was changed on the way, or is old. */
export function readEvent(body: string, headers: Headers): PaymentEvent | null {
  const secret = webhookSecret();
  const parts = (headers.get("stripe-signature") ?? "").split(",").map((part) => part.trim().split("=", 2));
  const time = parts.find(([name]) => name === "t")?.[1] ?? "";
  if (!secret || !/^\d{1,12}$/.test(time) || Math.abs(Date.now() / 1000 - Number(time)) > EVENT_MAX_AGE_SECONDS) return null;
  const expected = createHmac("sha256", secret).update(`${time}.${body}`, "utf8").digest();
  const real = parts.some(([name, value]) => {
    if (name !== "v1" || !/^[0-9a-f]{64}$/.test(value ?? "")) return false;
    return timingSafeEqual(Buffer.from(value, "hex"), expected);
  });
  if (!real) return null;
  try {
    const event = JSON.parse(body) as { id?: unknown; type?: unknown; created?: unknown; data?: { object?: Record<string, unknown> } };
    const id = text(event.id);
    const type = text(event.type);
    if (!id || !type) return null;
    const about = event.data?.object ?? {};
    // Newer versions of the company write the subscription of a bill in another place.
    const parent = (about.parent as { subscription_details?: { subscription?: unknown } } | null | undefined)?.subscription_details?.subscription;
    const subscriptionId = type.startsWith("customer.subscription.") ? text(about.id)
      : type.startsWith("checkout.session.") || type.startsWith("invoice.") ? text(about.subscription) ?? text(parent) : null;
    return { id: id.slice(0, 200), type: type.slice(0, 100), at: new Date((typeof event.created === "number" ? event.created : Number(time)) * 1000), subscriptionId };
  } catch {
    return null;
  }
}

export type PaidSubscription = {
  userId: string | null;
  plan: PaidPlan | null;
  period: Period;
  status: "waiting" | "paid" | "past_due" | "cancelled" | "ended";
  customerId: string;
  periodEnd: Date;
  cancelAtPeriodEnd: boolean;
};

/** How a subscription is right now. The app always asks, so events may come twice or in the wrong order. */
export async function readSubscription(subscriptionId: string): Promise<PaidSubscription> {
  const found = await call<{
    status: string; customer: string | { id: string }; cancel_at_period_end: boolean; cancel_at: number | null; current_period_end?: number; metadata?: Record<string, string>;
    items: { data: Array<{ current_period_end?: number; price: { id: string } }> };
  }>("GET", `/subscriptions/${encodeURIComponent(subscriptionId)}`);
  const price = found.items.data[0]?.price.id;
  const choice = PAID_PLANS.flatMap((plan) => PERIODS.map((period) => ({ plan, period }))).find(({ plan, period }) => price && setting(priceName(plan, period)) === price);
  const cancelAtPeriodEnd = found.cancel_at_period_end || found.cancel_at !== null;
  const running = found.status === "active" || found.status === "trialing";
  return {
    userId: text(found.metadata?.userId),
    plan: choice?.plan ?? null,
    period: choice?.period ?? "monthly",
    status: running ? (cancelAtPeriodEnd ? "cancelled" : "paid") : found.status === "past_due" ? "past_due" : found.status === "incomplete" || found.status === "paused" ? "waiting" : "ended",
    customerId: typeof found.customer === "string" ? found.customer : found.customer.id,
    periodEnd: new Date((found.current_period_end ?? found.items.data[0]?.current_period_end ?? 0) * 1000),
    cancelAtPeriodEnd,
  };
}
