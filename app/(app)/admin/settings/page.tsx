import { SettingSwitch, VideosPerDay } from "@/components/AdminForms";
import { PageHeader } from "@/components/PageHeader";
import { requireAdmin } from "@/lib/admin-log";
import { isSwitchOn, PLAN_SWITCHES, SWITCHES, teachingVideosPerDay, type SwitchKey } from "@/lib/app-settings";
import "../admin.css";

// Switches that change how the app works for everybody. The list is in lib/app-settings.ts.
export default async function AdminSettingsPage() {
  // Permission check: other people see the normal "not found" page.
  await requireAdmin();
  const keys = (Object.keys(SWITCHES) as SwitchKey[]).filter((key) => !(PLAN_SWITCHES as readonly string[]).includes(key));
  const [states, videosPerDay] = await Promise.all([Promise.all(keys.map(isSwitchOn)), teachingVideosPerDay()]);
  return (
    <section className="stack-page">
      <PageHeader back="/admin" title={{ py: "Shèzhì", en: "Settings" }} help={{ py: "Zhèxiē shèzhì duì suǒyǒu rén yǒuxiào", en: "These settings count for everybody." }} />
      {keys.map((key, index) => (
        <SettingSwitch key={key} settingKey={key} label={SWITCHES[key].label} help={SWITCHES[key].help} initial={states[index]} />
      ))}
      <VideosPerDay initial={videosPerDay} />
    </section>
  );
}
