import { SettingSwitch } from "@/components/AdminForms";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { requireAdmin } from "@/lib/admin-log";
import { isSwitchOn, SWITCHES, type SwitchKey } from "@/lib/app-settings";
import "../admin.css";

// Switches that change how the app works for everybody. The list is in lib/app-settings.ts.
export default async function AdminSettingsPage() {
  // Permission check: other people see the normal "not found" page.
  await requireAdmin();
  const keys = Object.keys(SWITCHES) as SwitchKey[];
  const states = await Promise.all(keys.map(isSwitchOn));
  return (
    <section className="stack-page">
      <BackLink href="/admin" />
      <h1><Bi label={{ py: "Shèzhì", en: "Settings" }} /></h1>
      {keys.map((key, index) => (
        <SettingSwitch key={key} settingKey={key} label={SWITCHES[key].label} help={SWITCHES[key].help} initial={states[index]} />
      ))}
    </section>
  );
}
