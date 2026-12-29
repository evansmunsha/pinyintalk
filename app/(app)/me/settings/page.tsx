import { Bell, GraduationCap, KeyRound, LifeBuoy, Shield, UserPen, UsersRound, Volume2 } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { RowCard, RowCards } from "@/components/RowCard";
import { SignOutButton } from "@/components/SignOutButton";
import { isMistakeReportAdmin } from "@/lib/admin";
import { waitingRequestCount } from "@/lib/follow";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { HELP, T } from "@/lib/ui-text";

// The Settings page: one card for each kind of setting. Every setting of the app is in one of these places, and only there.
export default async function SettingsPage() {
  const userId = await requireUserId();
  const [user, applied, isAdmin, waiting] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { role: true } }),
    prisma.teacherApplication.findFirst({ where: { userId }, select: { id: true } }),
    isMistakeReportAdmin(userId),
    waitingRequestCount(userId),
  ]);
  return (
    <section className="stack-page">
      <PageHeader title={T.settings} help={HELP.settings} back="/me" />
      <RowCards label="Settings">
        <RowCard href="/me/settings/profile" icon={UserPen} title={{ py: "Gèrén zīliào", en: "Profile" }} help={HELP.settingsProfile} />
        {/* Only for teachers, the admin and people who applied. Others find "Apply to teach" in the Community. */}
        {(user.role === "teacher" || applied || isAdmin) && <RowCard href="/me/settings/teaching" icon={GraduationCap} title={{ py: "Jiāoxué zīliào", en: "Teaching profile" }} help={HELP.settingsTeaching} />}
        <RowCard href="/me/settings/account" icon={KeyRound} title={{ py: "Zhànghào hé ānquán", en: "Account and security" }} help={HELP.settingsAccount} />
        <RowCard href="/me/settings/notifications" icon={Bell} title={{ py: "Tōngzhī", en: "Notifications" }} help={HELP.settingsNotifications} />
        <RowCard href="/me/settings/people" icon={UsersRound} title={{ py: "Rén hé yǐnsī", en: "People and privacy" }} help={HELP.settingsPeople} count={waiting} />
        <RowCard href="/me/settings/voice" icon={Volume2} title={{ py: "Yǔyīn", en: "Voice" }} help={HELP.settingsVoice} />
        <RowCard href="/me/settings/help" icon={LifeBuoy} title={{ py: "Fǎnkuì hé bāngzhù", en: "Feedback and help" }} help={HELP.settingsHelp} />
        {isAdmin && <RowCard href="/admin" icon={Shield} title={{ py: "Guǎnlǐ", en: "Admin room" }} help={HELP.settingsAdmin} />}
      </RowCards>
      <SignOutButton />
    </section>
  );
}
