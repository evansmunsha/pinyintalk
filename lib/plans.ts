import { LIMITS } from "@/lib/config";
import type { Label } from "@/lib/ui-text";

// The one place for the plans: prices, limits and badges. No server code here, so pages and the server read the same numbers.
// People see nothing of this while "Show plans and payments" is off (lib/subscriptions.ts asks the switch).
// A price here must be the same as the price at the payment company, because the company takes the money.

export type PaidPlan = "supporter" | "plus";
export type PlanKey = "free" | PaidPlan;
export type Period = "monthly" | "yearly";

type Plan = {
  name: Label;
  about: Label;
  /** In dollars. */
  price: Record<Period, number>;
  /** Talks with Mei in one day. */
  meiTalks: number;
  /** New voice clips in one day. Playing saved sounds never counts. */
  newClips: number;
  badge: Label | null;
};

export const PLANS: Record<PlanKey, Plan> = {
  free: {
    name: { py: "Miǎnfèi", en: "Free" }, about: { py: "Suǒyǒu de liànxí dōu zài", en: "All practice is here, and it stays free." },
    price: { monthly: 0, yearly: 0 }, meiTalks: LIMITS.meiDailyMessages, newClips: LIMITS.newClipsPerDay, badge: null,
  },
  supporter: {
    name: { py: "Zhīchízhě", en: "Supporter" }, about: { py: "Nǐ bāngzhù zhège yìngyòng", en: "You help to keep the app running." },
    price: { monthly: 3, yearly: 30 }, meiTalks: 60, newClips: 600, badge: { py: "Zhīchízhě", en: "Supporter" },
  },
  plus: {
    name: { py: "Plus", en: "Plus" }, about: { py: "Yǐhòu yǒu gèng hǎo de Zhōngwén shēngyīn", en: "Later with a stronger Chinese voice." },
    price: { monthly: 7, yearly: 60 }, meiTalks: 120, newClips: 1000, badge: { py: "Plus", en: "Plus" },
  },
};

export const PAID_PLANS = ["supporter", "plus"] as const;
export const PERIODS = ["monthly", "yearly"] as const;

/** Plus promises a voice that is not in the app yet. Until it is, its card says "Later" and nobody can pay for it. */
export const PLUS_FOR_SALE = false;

export const yearlySaving = (plan: PlanKey) => PLANS[plan].price.monthly * 12 - PLANS[plan].price.yearly;

/** Days with Mei before the small card on the home page may show. */
export const REMINDER_AFTER_DAYS = 5;

/** The server adds this to a message about a daily limit, only when plans are switched on. The page then shows a link instead of these words. */
export const PLANS_HINT = " [plans]";
export const withoutHint = (message: string) => message.replace(PLANS_HINT, "");

/** What a person sees about their own plan. */
export type MyPlanInfo = { plan: PaidPlan; period: Period; status: "paid" | "past_due" | "cancelled"; until: string };
