import { notFound } from "next/navigation";
import { AskQuestion } from "@/components/AskQuestion";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { LinkedText } from "@/components/LinkedText";
import { CommunityPost } from "@/components/CommunityPost";
import { JoinGroupButton } from "@/components/JoinGroupButton";
import { NoticeSwitches } from "@/components/NoticeSwitches";
import { UserProfileLink } from "@/components/UserProfileLink";
import { adminUserId } from "@/lib/admin";
import { isSwitchOn } from "@/lib/app-settings";
import { getBlockedIds } from "@/lib/community-access";
import { loadPosts } from "@/lib/community-posts";
import { mayShareLinks } from "@/lib/link-permission";
import { ifReady } from "@/lib/new-tables";
import { groupMuteKind } from "@/lib/notification-kinds";
import { PROFILE } from "@/lib/ui-text";
import prisma from "@/lib/prisma";
import { hidePicture, privacyFor } from "@/lib/privacy";
import { requireUserId } from "@/lib/session";

// One learning group: what it is about, and its posts for members.
export default async function CommunityGroupPage({ params }: { params: Promise<{ groupId: string }> }) {
  const userId = await requireUserId();
  const { groupId } = await params;
  const [group, user, learnersCanReply, adminId, blocked] = await Promise.all([
    prisma.communityGroup.findUnique({
      where: { id: groupId },
      include: {
        owner: { select: { id: true, name: true, profileImageUrl: true, role: true } },
        members: { where: { userId }, select: { id: true } },
      },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { role: true } }),
    isSwitchOn("learnersCanReply"),
    adminUserId(),
    getBlockedIds(userId),
  ]);
  if (!group) notFound();
  const blockedIds = new Set(blocked);
  const isMember = group.members.length > 0;
  const posts = isMember ? await loadPosts(userId, { groupId: group.id }, 50) : [];

  // A member can make this one group quiet. The same switch is under Settings, Notifications.
  const muteKind = groupMuteKind(group.id);
  const quiet = isMember && Boolean(await ifReady(() => prisma.notificationMute.findUnique({ where: { userId_kind: { userId, kind: muteKind } }, select: { kind: true } }), null));

  // The person who runs the group may have hidden their picture.
  const owner = hidePicture(await privacyFor(userId, [group.owner.id]), group.owner);

  return (
    <div className="space-y-4">
      <BackLink href="/community/groups" />
      <section className="space-y-2 rounded-lg bg-white p-4 shadow-sm">
        <h1 className="text-page font-semibold">{group.name}</h1>
        <p><LinkedText text={group.description} links={mayShareLinks({ role: group.owner.role, isAdmin: group.owner.id === adminId })} /></p>
        <div className="flex flex-wrap items-center gap-2 text-help text-stone-500">
          <UserProfileLink userId={owner.id} name={owner.name} imageUrl={owner.profileImageUrl} size={28} />
          <Bi label={PROFILE.groupTeacher} align="start" />
        </div>
        <JoinGroupButton groupId={group.id} isMember={isMember} isOwner={group.ownerId === userId} />
        {isMember && <NoticeSwitches rows={[{ kind: muteKind, label: { py: "Xiǎozǔ tōngzhī", en: "Notifications from this group" }, on: !quiet }]} />}
      </section>
      {isMember && <AskQuestion groupId={group.id} />}
      {!isMember && <p className="rounded-lg bg-amber-50 p-3"><Bi label={{ py: "Jiārù xiǎozǔ hòu kěyǐ kànjiàn hé fābiǎo tiězi.", en: "Join the group to see and post in its feed." }} align="start" /></p>}
      {isMember && posts.length === 0 && <p className="rounded-lg bg-white p-4"><Bi label={{ py: "Zhèlǐ hái méiyǒu tiězi.", en: "No posts in this group yet." }} align="start" /></p>}
      {posts.map((question) => <CommunityPost key={question.id} question={question} currentUserId={userId} currentUserRole={user?.role} learnersCanReply={learnersCanReply} adminId={adminId} blockedIds={blockedIds} />)}
    </div>
  );
}
