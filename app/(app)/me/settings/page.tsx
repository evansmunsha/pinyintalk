import { Bell, Database, GraduationCap, HeartHandshake, History, KeyRound, LifeBuoy, Shield, UserPen, UsersRound, Volume2 } from "lucide-react";
import type { ReactNode } from "react";
import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
import { MyPlan } from "@/components/Plans";
import { PrivacyGlance } from "@/components/PrivacyGlance";
import { RowCard, RowCards } from "@/components/RowCard";
import { SignOutButton } from "@/components/SignOutButton";
import { waitingAppeals } from "@/lib/age-lock";
import { isMistakeReportAdmin } from "@/lib/admin";
import { waitingRequestCount } from "@/lib/follow";
import prisma from "@/lib/prisma";
import { ownVisibility } from "@/lib/profile-visibility";
import { myPlan, plansOn } from "@/lib/subscriptions";
import { requireUserId } from "@/lib/session";
import { HELP, T, TEACHING_PROFILE, EDIT_PROFILE, type Label } from "@/lib/ui-text";

// One group of settings with its heading.
function Group({ title, help, children }: { title: Label; help?: Label; children: ReactNode }) {
  return (
    <section className="form-stack">
      <h2><Bi label={title} reportable={false} /></h2>
      {help && <Help label={help} />}
      <RowCards label={title.en}>{children}</RowCards>
    </section>
  );
}

// The Settings page: first what other people see, then every setting under a clear heading. Every setting of the app is in one of these places, and only there.
export default async function SettingsPage() {
  const userId = await requireUserId();
  const [user, applied, isAdmin, waiting, own, plans, plan] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { role: true, chatInvitesEnabled: true } }),
    prisma.teacherApplication.findFirst({ where: { userId }, select: { id: true } }),
    isMistakeReportAdmin(userId),
    waitingRequestCount(userId),
    ownVisibility(userId),
    plansOn(),
    myPlan(userId),
  ]);
  // The admin sees a number on the Admin room when somebody asks about an age lock.
  const ageAppeals = isAdmin ? await waitingAppeals() : 0;
  const alwaysPublic = isAdmin || user.role === "teacher";
  return (
    <section className="stack-page settings-page">
      <PageHeader title={T.settings} help={HELP.settings} back="/me" />
      <PrivacyGlance visibility={alwaysPublic ? "everyone" : own.visibility} hidePicture={own.hidePicture} invites={user.chatInvitesEnabled} alwaysPublic={alwaysPublic} />

      {plan && <MyPlan info={plan} />}
      <Group title={{ py: "Zhànghào", en: "Account" }}>
        <RowCard href="/me/settings/account" icon={KeyRound} title={{ py: "Yóuxiāng hé mìmǎ", en: "Email and password" }} help={HELP.settingsAccount} />
        {plans && <RowCard href="/plans" icon={HeartHandshake} title={{ py: "Jìhuà", en: "Plans" }} help={{ py: "Kàn jìhuà hé jiàqián", en: "See the plans and the prices." }} />}
      </Group>
      <Group title={{ py: "Zīliào", en: "Profile" }}>
        <RowCard href="/me/settings/profile" icon={UserPen} title={EDIT_PROFILE} help={HELP.settingsProfile} />
        {/* Only for teachers, the admin and people who applied. Others find "Apply to teach" in the Community. */}
        {(user.role === "teacher" || applied || isAdmin) && <RowCard href="/me/settings/teaching" icon={GraduationCap} title={TEACHING_PROFILE} help={HELP.settingsTeaching} />}
      </Group>
      <Group title={{ py: "Yǐnsī hé ānquán", en: "Privacy and safety" }}>
        <RowCard href="/me/settings/people" icon={UsersRound} title={{ py: "Rén hé yǐnsī", en: "People and privacy" }} help={HELP.settingsPeople} count={waiting} />
      </Group>
      <Group title={{ py: "Tíxǐng", en: "Alerts" }}>
        <RowCard href="/me/settings/notifications" icon={Bell} title={{ py: "Tōngzhī", en: "Notifications" }} help={HELP.settingsNotifications} />
      </Group>
      <Group title={{ py: "Yǔyán hé xiǎnshì", en: "Language and display" }} help={{ py: "Shēnsè huò qiǎnsè: diǎn yèmiàn shàngmiàn de tàiyáng huò yuèliang", en: "Dark or light: tap the sun or the moon at the top of any page." }}>
        <RowCard href="/me/settings/voice" icon={Volume2} title={{ py: "Yǔyīn", en: "Voice" }} help={HELP.settingsVoice} />
      </Group>
      <Group title={{ py: "Shùjù", en: "Data" }}>
        <RowCard href="/history" icon={History} title={T.history} help={{ py: "Kàn huò shānchú nǐ shuō guo de huà", en: "See or delete what you said to Mei and in Say it." }} />
        <RowCard href="/me/settings/data" icon={Database} title={{ py: "Wǒ de shùjù", en: "My data" }} help={HELP.settingsData} />
      </Group>
      <Group title={{ py: "Bāngzhù", en: "Help" }}>
        <RowCard href="/me/settings/help" icon={LifeBuoy} title={{ py: "Fǎnkuì hé bāngzhù", en: "Feedback and help" }} help={HELP.settingsHelp} />
        {isAdmin && <RowCard href="/admin" icon={Shield} title={{ py: "Guǎnlǐ", en: "Admin room" }} help={HELP.settingsAdmin} count={ageAppeals} />}
      </Group>
      <SignOutButton />
    </section>
  );
}
