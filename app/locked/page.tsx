import type { Metadata } from "next";
import { Lock } from "lucide-react";
import { AgeAppealForm } from "@/components/AgeAppealForm";
import { AppLogo } from "@/components/AppLogo";
import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import { SignOutButton } from "@/components/SignOutButton";
import { daysLeft, lockOf, newestAppeal, removalDay } from "@/lib/age-lock";
import { WHY_LOCKED } from "@/lib/age-lock-words";
import { UNDER_AGE_DAYS } from "@/lib/config";
import { dayInZambia } from "@/lib/dates";
import { requireLockedUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Account locked", robots: { index: false, follow: false } };

const DAY = 86_400_000;

// The only page a person sees whose account is locked because they are under 18. It shows nothing of the account itself.
export default async function LockedPage() {
  const userId = await requireLockedUserId();
  const lock = await lockOf(userId);
  // The admin opened the account a moment ago: the next page load goes to the app by itself.
  if (!lock) return null;
  const appeal = await newestAppeal(userId, lock.since);
  const waiting = appeal !== "off" && appeal !== null && !appeal.answeredAt;
  const kept = appeal !== "off" && appeal?.answer === "kept";
  const lastDay = dayInZambia(removalDay(lock.since));
  // One appeal a day. While one waits, there is no button.
  const mayAsk = appeal !== "off" && !waiting && (appeal === null || Date.now() - appeal.createdAt.getTime() >= DAY);

  return (
    <main className="locked-page stack-page">
      <AppLogo />
      <section className="card form-stack" aria-labelledby="locked-title">
        <span className="locked-icon"><Lock size={24} aria-hidden="true" /></span>
        <h1 id="locked-title"><Bi label={{ py: "Nǐ de zhànghào suǒ shàng le", en: "Your account is locked because you are under 18." }} reportable={false} /></h1>
        <Bi label={{ py: "Mǎn shíbā suì yǐhòu, huānyíng nǐ zài lái. Xièxie nǐ de chéngshí", en: "You can come back when you are 18. Thank you for being honest." }} reportable={false} />
        <div className="app-quote form-stack">
          <Bi label={{ py: "Wèishénme?", en: "Why?" }} reportable={false} />
          <Bi label={WHY_LOCKED[lock.reason]} reportable={false} />
        </div>
        <Bi label={{ py: `Sānshí tiān hòu, zhànghào huì shānchú`, en: `After ${UNDER_AGE_DAYS} days the account is removed.` }} reportable={false} />
        {!waiting && <Help label={{ py: `Hái yǒu ${daysLeft(lock.since)} tiān`, en: `${daysLeft(lock.since)} days left, until ${lastDay.en}.` }} />}
        {kept && <p role="status" className="app-banner"><Bi label={{ py: "Zhànghào hái shì suǒ shàng de. Mǎn shíbā suì yǐhòu, huānyíng nǐ zài lái", en: "The lock stays. You can come back when you are 18." }} reportable={false} /></p>}
        {waiting && (
          <div role="status" className="app-banner form-stack">
            <Bi label={{ py: "Wǒmen shōu dào le. Wǒmen huì kàn de", en: "We received it. We will look at it." }} reportable={false} />
            <Bi label={{ py: "Wǒmen kàn de shíhou, nǐ de zhànghào huì bǎoliú", en: "While we look at it, your account is kept." }} reportable={false} />
          </div>
        )}
      </section>
      <AgeAppealForm reason={lock.reason} state={appeal === "off" ? "off" : mayAsk ? "ask" : "hidden"} />
      <SignOutButton />
    </main>
  );
}
