import type { ReactNode } from "react";
import { Bi, ErrorBox } from "@/components/Bi";
import { PageHeader } from "@/components/PageHeader";
import { MyPlan, NotFinishedCard, PlanBadge, PlanCards, PlanReminder, ThanksCard } from "@/components/Plans";
import { SeePlans } from "@/components/SeePlans";
import { requireAdmin } from "@/lib/admin-log";
import type { MyPlanInfo } from "@/lib/plans";
import type { Label } from "@/lib/ui-text";

// Every part people would see, with made-up data. The buttons do nothing. It works while plans are off.
const INFO: MyPlanInfo = { plan: "supporter", period: "monthly", status: "paid", until: "2027-02-15T10:00:00.000Z" };

function Part({ title, children }: { title: Label; children: ReactNode }) {
  return <section className="form-stack plan-preview-part"><h2><Bi label={title} reportable={false} /></h2>{children}</section>;
}

export default async function PlansPreviewPage() {
  await requireAdmin();
  return (
    <section className="stack-page">
      <PageHeader back="/admin/plans" title={{ py: "Guǎnlǐyuán yùlǎn", en: "Admin preview" }} help={{ py: "Zhèxiē bú shì zhēn de", en: "Made-up examples. The buttons do nothing here." }} />
      <Part title={{ py: "Jìhuà yèmiàn", en: "The page Plans" }}><PlanCards current="free" showPlus={false} preview /></Part>
      <Part title={{ py: "Yǒu Plus de shíhou", en: "The same page with Plus" }}><PlanCards current="supporter" showPlus preview /></Part>
      <Part title={{ py: "Míngzi pángbiān de biāozhì", en: "The badge beside a name" }}><div className="card plan-head"><strong>Lina</strong><PlanBadge plan="supporter" /></div></Part>
      <Part title={{ py: "Zài Shèzhì lǐ", en: "My plan, in Settings" }}><MyPlan info={INFO} preview /><MyPlan info={{ ...INFO, status: "cancelled" }} preview /><MyPlan info={{ ...INFO, status: "past_due" }} preview /></Part>
      <Part title={{ py: "Jīntiān yòng wán le", en: "When a daily limit is reached" }}>
        <div className="card form-stack"><Bi label={{ py: "Míngtiān zài lái", en: "No messages left today. Come back tomorrow." }} reportable={false} /><SeePlans preview /></div>
        <ErrorBox message="You heard many new sounds today. Saved sounds still play. New ones come back tomorrow." />
      </Part>
      <Part title={{ py: "Zhǔyè de xiǎo kǎpiàn", en: "The small card on the home page" }}><PlanReminder preview /></Part>
      <Part title={{ py: "Xièxie yèmiàn", en: "The page Thank you" }}><ThanksCard preview /></Part>
      <Part title={{ py: "Méi wánchéng yèmiàn", en: "The page Not finished" }}><NotFinishedCard preview /></Part>
    </section>
  );
}
