"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, CircleCheck, CircleSlash, CreditCard, EyeOff, Heart, HeartHandshake } from "lucide-react";
import { Bi, ErrorBox } from "@/components/Bi";
import { SeePlans } from "@/components/SeePlans";
import { Help } from "@/components/Help";
import { fullDateLabel } from "@/lib/dates";
import { PERIODS, PLANS, PLUS_FOR_SALE, yearlySaving, type MyPlanInfo, type PaidPlan, type Period, type PlanKey } from "@/lib/plans";
import type { Label } from "@/lib/ui-text";
import { useClosed } from "@/lib/useClosed";

// Everything people see about plans. No part of it is on a page while "Show plans and payments" is off.
// The admin sees all parts with made-up data in the Admin room, Plans preview. There "preview" makes the buttons do nothing.

const PERIOD_NAMES: Record<Period, Label> = { monthly: { py: "Měi yuè", en: "Monthly" }, yearly: { py: "Měi nián", en: "Yearly" } };

// Asks the server for the address of a page of the payment company, and goes there.
async function openPaymentPage(path: "start" | "manage", body?: object): Promise<string> {
  try {
    const answer = await fetch(`/api/payments/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) });
    const data = (await answer.json().catch(() => null)) as { url?: string; error?: string } | null;
    if (!answer.ok || !data?.url) return data?.error ?? "This page could not open. Please try again.";
    window.location.assign(data.url);
    return "";
  } catch {
    return "Network problem. Please check your internet and try again.";
  }
}

const Points = ({ plan }: { plan: PlanKey }) => {
  const { meiTalks, newClips, badge } = PLANS[plan];
  const points: Label[] = [
    { py: `Měi tiān gēn Mei shuō ${meiTalks} cì`, en: `${meiTalks} talks with Mei a day` },
    { py: `Měi tiān ${newClips} gè xīn shēngyīn`, en: `${newClips} new sounds a day` },
    ...(badge ? [{ py: "Míngzi pángbiān yǒu yí gè xiǎo biāozhì", en: "A small badge beside your name" }] : [{ py: "Fùxí, shèqū hé yóuxì", en: "Review, Community and games" }]),
  ];
  return <ul className="plan-points">{points.map((point) => <li key={point.en}><Check size={18} aria-hidden="true" /><Bi label={point} reportable={false} /></li>)}</ul>;
};

// The three cards: side by side on a computer, under each other on a phone.
export function PlanCards({ current, showPlus, preview = false }: { current: PlanKey; showPlus: boolean; preview?: boolean }) {
  const [period, setPeriod] = useState<Period>("monthly");
  const [busy, setBusy] = useState<PaidPlan | null>(null);
  const [problem, setProblem] = useState<{ plan: PaidPlan; message: string } | null>(null);

  async function choose(plan: PaidPlan) {
    if (preview) return;
    setProblem(null);
    setBusy(plan);
    const message = await openPaymentPage("start", { plan, period });
    if (message) { setProblem({ plan, message }); setBusy(null); }
  }

  const keys: PlanKey[] = showPlus ? ["free", "supporter", "plus"] : ["free", "supporter"];
  return (
    <div className="form-stack">
      <div className="plan-periods" role="radiogroup" aria-label="Pay monthly or yearly">
        {PERIODS.map((key) => (
          <button key={key} type="button" role="radio" aria-checked={period === key} className="plan-period" onClick={() => setPeriod(key)}><Bi label={PERIOD_NAMES[key]} align="center" reportable={false} /></button>
        ))}
      </div>
      <div className="plan-cards">
        {keys.map((key) => {
          const plan = PLANS[key];
          const later = key === "plus" && !PLUS_FOR_SALE;
          const saving = yearlySaving(key);
          return (
            <section key={key} className="card plan-card" aria-label={plan.name.en} data-start={key === "supporter" || undefined}>
              <div className="plan-head">
                <h2><Bi label={plan.name} reportable={false} /></h2>
                {key === "supporter" && <span className="plan-mark"><Bi label={{ py: "Cóng zhèlǐ kāishǐ", en: "Start here" }} reportable={false} /></span>}
                {later && <span className="plan-mark plan-mark--quiet"><Bi label={{ py: "Yǐhòu", en: "Later" }} reportable={false} /></span>}
              </div>
              <p className="plan-price"><strong>${plan.price[period]}</strong>{key !== "free" && <Bi label={period === "monthly" ? { py: "yí gè yuè", en: "a month" } : { py: "yì nián", en: "a year" }} reportable={false} />}</p>
              {/* The line keeps its place, so the cards do not jump when the person changes the period. */}
              <div className="plan-saving" data-off={period === "monthly" || saving <= 0 || undefined}><Bi label={{ py: `Yì nián shěng ${saving} měiyuán`, en: `You save $${saving} a year` }} reportable={false} /></div>
              <Help label={plan.about} />
              <Points plan={key} />
              <div className="plan-action">
                {key === current ? <span className="plan-now"><CircleCheck size={18} aria-hidden="true" /><Bi label={{ py: "Nǐ xiànzài de jìhuà", en: "Your plan now" }} reportable={false} /></span>
                  : key !== "free" && !later && current === "free" && (
                    <button type="button" className="button primary" disabled={busy !== null} onClick={() => void choose(key)}><Heart size={18} aria-hidden="true" /><Bi label={busy === key ? { py: "Qǐng děng yíxià", en: "One moment…" } : { py: `Xuǎn ${plan.name.py}`, en: `Choose ${plan.name.en}` }} reportable={false} /></button>
                  )}
              </div>
              {problem?.plan === key && <ErrorBox message={problem.message} />}
            </section>
          );
        })}
      </div>
      <Help label={{ py: "Fùkuǎn yèmiàn shì fùkuǎn gōngsī de", en: "Prices are in US dollars. The payment page is run by the payment company. This app never sees your card." }} />
    </div>
  );
}

// The small mark beside the name of a person who pays. It has a grey line and a heart, never a tone colour or the colour of a teacher.
export function PlanBadge({ plan }: { plan: PaidPlan }) {
  const badge = PLANS[plan].badge;
  return badge && <span className="plan-badge"><HeartHandshake size={16} aria-hidden="true" /><Bi label={badge} reportable={false} /></span>;
}

const STATUS: Record<MyPlanInfo["status"], (day: Label) => Label> = {
  paid: (day) => ({ py: `Xià cì fùkuǎn: ${day.py}`, en: `Renews on ${day.en}` }),
  past_due: () => ({ py: "Fùkuǎn méi chénggōng. Qǐng kànkan nǐ de kǎ", en: "The last payment did not work. Tap Manage and look at your card." }),
  cancelled: (day) => ({ py: `Kěyǐ yòng dào ${day.py}`, en: `Cancelled. It works until ${day.en}, and then you are on Free.` }),
};

// "My plan" in Settings. Changing the card and cancelling are on the page of the payment company.
export function MyPlan({ info, preview = false }: { info: MyPlanInfo; preview?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function manage() {
    if (preview) return;
    setError("");
    setBusy(true);
    const message = await openPaymentPage("manage");
    if (message) { setError(message); setBusy(false); }
  }
  return (
    <section className="card form-stack" aria-label="My plan">
      <div className="plan-head"><h2><Bi label={{ py: "Wǒ de jìhuà", en: "My plan" }} reportable={false} /></h2><PlanBadge plan={info.plan} /></div>
      <span suppressHydrationWarning><Bi label={STATUS[info.status](fullDateLabel(new Date(info.until)))} reportable={false} /></span>
      <button type="button" className="button self-start" disabled={busy} onClick={() => void manage()}><CreditCard size={18} aria-hidden="true" /><Bi label={{ py: "Guǎnlǐ huò qǔxiāo", en: "Manage or cancel" }} reportable={false} /></button>
      <Help label={{ py: "Qǔxiāo yǐhòu, nǐ de dōngxi dōu hái zài", en: "If you cancel, everything you saved stays." }} />
      <ErrorBox message={error} />
    </section>
  );
}

// The one small reminder on the home page. The eye icon hides it for good.
export function PlanReminder({ preview = false }: { preview?: boolean }) {
  const [closed, close] = useClosed("plans-reminder");
  if (closed && !preview) return null;
  return (
    <section className="card watch-card" aria-label="Support Pinyin Talk">
      <div className="watch-card-play plan-reminder">
        <span className="watch-card-words"><Bi label={{ py: "Nǐ xǐhuan Pinyin Talk ma?", en: "Do you like Pinyin Talk? You can help to keep it running." }} reportable={false} /><SeePlans preview={preview} /></span>
      </div>
      <button type="button" className="app-icon-button" aria-label="Hide this card for good" title="Hide" onClick={() => { if (!preview) close(); }}><EyeOff size={18} aria-hidden="true" /></button>
    </section>
  );
}

const HomeLink = ({ preview, href, label }: { preview: boolean; href: string; label: Label }) => preview
  ? <span className="button primary self-start"><Bi label={label} reportable={false} /></span>
  : <Link href={href} className="button primary self-start"><Bi label={label} reportable={false} /></Link>;

export function ThanksCard({ preview = false }: { preview?: boolean }) {
  return (
    <section className="card form-stack">
      <CircleCheck size={36} aria-hidden="true" className="plan-big-icon" />
      <Bi label={{ py: "Xièxie nǐ de zhīchí!", en: "Thank you for your support!" }} reportable={false} />
      <Help label={{ py: "Nǐ de jìhuà jǐ fēnzhōng hòu xiǎnshì zài Shèzhì lǐ", en: "Your plan shows in Settings in a few minutes. The payment company sends you the bill by email." }} />
      <HomeLink preview={preview} href="/dashboard" label={{ py: "Huí zhǔyè", en: "Back to the home page" }} />
    </section>
  );
}

export function NotFinishedCard({ preview = false }: { preview?: boolean }) {
  return (
    <section className="card form-stack">
      <CircleSlash size={36} aria-hidden="true" className="plan-big-icon plan-big-icon--quiet" />
      <Bi label={{ py: "Nǐ méiyǒu fù qián", en: "The payment was not finished. You paid nothing." }} reportable={false} />
      <Help label={{ py: "Miǎnfèi de liànxí dōu hái zài", en: "All free practice is still here. You can try again any time." }} />
      <HomeLink preview={preview} href="/plans" label={{ py: "Kàn jìhuà", en: "See plans" }} />
    </section>
  );
}
