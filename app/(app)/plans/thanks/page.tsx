import { PageHeader } from "@/components/PageHeader";
import { ThanksCard } from "@/components/Plans";
import { plansTitle, requirePlans } from "@/lib/plans-page";

export const generateMetadata = () => plansTitle("Thank you");

// The payment company sends the person here. This page changes nothing: only a signed event of the company changes a plan.
export default async function ThanksPage() {
  await requirePlans();
  return <section className="stack-page"><PageHeader title={{ py: "Xièxie", en: "Thank you" }} /><ThanksCard /></section>;
}
