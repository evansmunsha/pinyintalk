import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import { NoticeSwitches } from "@/components/NoticeSwitches";
import { SettingsHeader } from "@/components/PageHeader";
import { PhoneAlerts } from "@/components/PhoneAlerts";
import { followEmailSwitch } from "@/lib/follow-email";
import { ifReady } from "@/lib/new-tables";
import { FOLLOW_EMAIL_KIND, groupMuteKind, NOTICE_KINDS } from "@/lib/notification-kinds";
import { phoneAlertKey } from "@/lib/phone-alerts";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { FOLLOW_EMAIL, HELP } from "@/lib/ui-text";

// Settings, Notifications: one switch for each kind of notification, and one for each group.
export default async function NotificationSettingsPage() {
  const userId = await requireUserId();
  const [mutes, groups, alertKey, emails] = await Promise.all([
    ifReady(() => prisma.notificationMute.findMany({ where: { userId }, select: { kind: true } }), []),
    prisma.communityGroupMember.findMany({ where: { userId }, orderBy: { createdAt: "asc" }, select: { group: { select: { id: true, name: true } } } }),
    phoneAlertKey(),
    followEmailSwitch(userId),
  ]);
  const off = new Set(mutes.map((mute) => mute.kind));

  return (
    <section className="stack-page">
      <SettingsHeader title={{ py: "Tōngzhī", en: "Notifications" }} help={HELP.settingsNotifications} />
      {alertKey && <PhoneAlerts publicKey={alertKey} />}
      <Help label={{ py: "Guāndiào yǐhòu, zhè zhǒng tōngzhī bú huì lái, shénme dōu bú huì shānchú. Guǎnlǐyuán de xiāoxi yízhí huì dào", en: "Off: you do not hear about it, in the app or on your phone. Nothing is deleted. Messages from the admin always arrive." }} />
      <section className="card form-stack" aria-label="Kinds of notifications">
        <NoticeSwitches rows={Object.entries(NOTICE_KINDS).map(([kind, label]) => ({ kind, label, on: !off.has(kind) }))} />
      </section>
      {/* Hidden while the table is not in the database, or emails are not set up. */}
      {emails && (
        <section className="card form-stack">
          <h2><Bi label={FOLLOW_EMAIL.title} /></h2>
          <NoticeSwitches rows={[{ kind: FOLLOW_EMAIL_KIND, label: FOLLOW_EMAIL.label, on: emails.on, locked: !emails.confirmed }]} />
          <Help label={emails.confirmed ? FOLLOW_EMAIL.help : FOLLOW_EMAIL.confirmFirst} />
        </section>
      )}
      {groups.length > 0 && (
        <section className="card form-stack">
          <h2><Bi label={{ py: "Wǒ de xiǎozǔ", en: "My groups" }} /></h2>
          <Help label={{ py: "Guāndiào tài máng de xiǎozǔ", en: "Switch off a group that is too busy." }} />
          <NoticeSwitches rows={groups.map(({ group }) => ({ kind: groupMuteKind(group.id), label: { py: "Xiǎozǔ tōngzhī", en: group.name }, on: !off.has(groupMuteKind(group.id)) }))} />
        </section>
      )}
    </section>
  );
}
