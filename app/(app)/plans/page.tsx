import { PageHeader } from "@/components/PageHeader";
import { MyPlan, PlanCards } from "@/components/Plans";
import { plansTitle, requirePlans } from "@/lib/plans-page";
import { getPlan, myPlan, plusOn } from "@/lib/subscriptions";

export const generateMetadata = () => plansTitle("Plans");

export default async function PlansPage() {
  const { userId, testing } = await requirePlans();
  const [current, info, showPlus] = await Promise.all([getPlan(userId), myPlan(userId, testing), plusOn()]);
  return (
    <section className="stack-page">
      <PageHeader back="/me/settings" title={{ py: "Jìhuà", en: "Plans" }} help={testing ? { py: "Guǎnlǐyuán de cèshì", en: "Admin preview. Test mode: no real money moves." } : { py: "Miǎnfèi de yìzhí miǎnfèi", en: "What is free stays free." }} />
      {info && <MyPlan info={info} />}
      <PlanCards current={current} showPlus={showPlus} />
    </section>
  );
}
