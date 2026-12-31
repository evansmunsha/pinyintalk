import Link from "next/link";
import { CircleCheck, CircleMinus, Eye } from "lucide-react";
import { SettingSwitch } from "@/components/AdminForms";
import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
import { requireAdmin } from "@/lib/admin-log";
import { zambiaTime } from "@/lib/app-day";
import { isSwitchOn, PLAN_SWITCHES, SWITCHES } from "@/lib/app-settings";
import { paymentMode, paymentSettings } from "@/lib/payments";
import { PAID_PLANS, PLANS } from "@/lib/plans";
import { lastEvents, planCounts } from "@/lib/subscriptions";

const MODE = {
  off: { py: "Hái méiyǒu mìyào", en: "No key yet. That is fine while plans are off." },
  test: { py: "Cèshì", en: "Test mode. No real money moves." },
  live: { py: "Zhēn de qián", en: "Live. Real money moves." },
} as const;

// Plans and payments, only for the admin: the two switches, the settings, how many people pay, and the last events.
export default async function AdminPlansPage() {
  await requireAdmin();
  const [states, counts, events] = await Promise.all([Promise.all(PLAN_SWITCHES.map(isSwitchOn)), planCounts(), lastEvents()]);
  const mode = paymentMode();
  return (
    <section className="stack-page">
      <PageHeader back="/admin" title={{ py: "Jìhuà yùlǎn", en: "Plans preview" }} help={{ py: "Zhǐyǒu nǐ kàndào zhège yèmiàn", en: "Only you see this page. While the first switch is off, nobody else sees anything about plans." }} />
      <div className="form-actions">
        <Link href="/admin/plans/preview" className="button primary"><Eye size={18} aria-hidden="true" /><Bi label={{ py: "Kàn suǒyǒu de bùfen", en: "See how it will look" }} reportable={false} /></Link>
        {mode === "test" && <Link href="/plans" className="button"><Bi label={{ py: "Shì yí cì fùkuǎn", en: "Try a test payment" }} reportable={false} /></Link>}
      </div>
      {PLAN_SWITCHES.map((key, index) => <SettingSwitch key={key} settingKey={key} label={SWITCHES[key].label} help={SWITCHES[key].help} initial={states[index]} />)}
      <section className="card form-stack">
        <h2><Bi label={{ py: "Fùkuǎn shèzhì", en: "Payment settings" }} reportable={false} /></h2>
        <Bi label={MODE[mode]} reportable={false} />
        <ul className="plan-points">
          {paymentSettings().map(({ name, set }) => <li key={name}>{set ? <CircleCheck size={18} aria-hidden="true" /> : <CircleMinus size={18} aria-hidden="true" />}<span className="break-all">{name}: {set ? "set" : "not set"}</span></li>)}
        </ul>
        <Help label={{ py: "Mìyào cónglái bù xiǎnshì", en: "A key is never shown." }} />
      </section>
      <section className="card form-stack">
        <h2><Bi label={{ py: "Duōshao rén", en: "People with a plan" }} reportable={false} /></h2>
        {counts ? <ul className="plan-points">{PAID_PLANS.map((plan) => <li key={plan}><strong>{counts[plan]}</strong><Bi label={PLANS[plan].name} reportable={false} /></li>)}</ul>
          : <Bi label={{ py: "Shùjùkù hái méi gēngxīn", en: "The database push was not done yet." }} reportable={false} />}
      </section>
      <section className="card form-stack">
        <h2><Bi label={{ py: "Zuìhòu de xiāoxi", en: "Last events" }} reportable={false} /></h2>
        {events.length === 0 ? <Bi label={{ py: "Hái méiyǒu", en: "Nothing yet" }} reportable={false} />
          : <ul className="plan-events">{events.map((event) => <li key={event.id}><span className="break-all">{event.type}</span><small>{zambiaTime(event.createdAt)}</small></li>)}</ul>}
        <Help label={{ py: "Zhèlǐ méiyǒu míngzi, yě méiyǒu kǎ", en: "Only the kind and the time. No names, emails or cards." }} />
      </section>
    </section>
  );
}
