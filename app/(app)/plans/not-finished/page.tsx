import { PageHeader } from "@/components/PageHeader";
import { NotFinishedCard } from "@/components/Plans";
import { plansTitle, requirePlans } from "@/lib/plans-page";

export const generateMetadata = () => plansTitle("Not finished");

export default async function NotFinishedPage() {
  await requirePlans();
  return <section className="stack-page"><PageHeader title={{ py: "Méi wánchéng", en: "Not finished" }} /><NotFinishedCard /></section>;
}
