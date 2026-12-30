import { DataCard } from "@/components/AccountForms";
import { SettingsHeader } from "@/components/PageHeader";
import { requireUserId } from "@/lib/session";
import { HELP } from "@/lib/ui-text";

// Settings, My data: read or save everything the person wrote, or delete the account.
export default async function DataSettingsPage() {
  await requireUserId();
  return (
    <section className="stack-page">
      <SettingsHeader title={{ py: "Wǒ de shùjù", en: "My data" }} help={HELP.settingsData} />
      <DataCard />
    </section>
  );
}
