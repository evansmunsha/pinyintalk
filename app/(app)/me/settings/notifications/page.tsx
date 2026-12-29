import { BackToSettings } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { NoticeSwitches } from "@/components/NoticeSwitches";
import { ifReady } from "@/lib/new-tables";
import { groupMuteKind, NOTICE_KINDS } from "@/lib/notification-kinds";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

// Settings, Notifications: one switch for each kind of notification, and one for each group.
export default async function NotificationSettingsPage() {
  const userId = await requireUserId();
  const [mutes, groups] = await Promise.all([
    ifReady(() => prisma.notificationMute.findMany({ where: { userId }, select: { kind: true } }), []),
    prisma.communityGroupMember.findMany({ where: { userId }, orderBy: { createdAt: "asc" }, select: { group: { select: { id: true, name: true } } } }),
  ]);
  const off = new Set(mutes.map((mute) => mute.kind));

  return (
    <section className="stack-page">
      <BackToSettings />
      <h1><Bi label={{ py: "Tōngzhī", en: "Notifications" }} /></h1>
      <p>Notifications come to the bell at the top. Messages from the admin and answers about a teacher application always arrive.</p>
      <section className="card form-stack" aria-label="Kinds of notifications">
        <NoticeSwitches rows={Object.entries(NOTICE_KINDS).map(([kind, label]) => ({ kind, label, on: !off.has(kind) }))} />
      </section>
      {groups.length > 0 && (
        <section className="card form-stack">
          <h2><Bi label={{ py: "Wǒ de xiǎozǔ", en: "My groups" }} reportable={false} /></h2>
          <p className="form-help">Switch off one group that is too busy. When “New posts in my groups” is off, all groups are quiet.</p>
          <NoticeSwitches rows={groups.map(({ group }) => ({ kind: groupMuteKind(group.id), label: { py: "Xiǎozǔ tōngzhī", en: group.name }, on: !off.has(groupMuteKind(group.id)) }))} />
        </section>
      )}
    </section>
  );
}
