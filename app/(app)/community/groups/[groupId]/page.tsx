import { notFound } from "next/navigation";
import { AskQuestion } from "@/components/AskQuestion";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { LinkedText } from "@/components/LinkedText";
import { CommunityPost } from "@/components/CommunityPost";
import { JoinGroupButton } from "@/components/JoinGroupButton";
import { NoticeSwitches } from "@/components/NoticeSwitches";
import { GroupCover } from "@/components/GroupCover";
import { GroupCoverButton } from "@/components/GroupCoverButton";
import { GroupOwner } from "@/components/GroupOwner";
import { GroupTeacherTools } from "@/components/GroupTeacherTools";
import { ShareButton } from "@/components/ShareButton";
import { adminUserId } from "@/lib/admin";
import { isSwitchOn } from "@/lib/app-settings";
import { getBlockedIds } from "@/lib/community-access";
import { loadPosts } from "@/lib/community-posts";
import { mayShareLinks } from "@/lib/link-permission";
import { ifReady } from "@/lib/new-tables";
import { groupMuteKind } from "@/lib/notification-kinds";
import { GROUP } from "@/lib/ui-text";
import { readCovers } from "@/lib/group-cover";
import { pinnedPostOf, postExtrasReady } from "@/lib/post-extra";
import { quizzesReady } from "@/lib/quiz";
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
      // Every field is named, so a new column that is not in the database yet cannot stop this page.
      select: {
        id: true, name: true, description: true, ownerId: true,
        owner: { select: { id: true, name: true, profileImageUrl: true, role: true } },
        members: { where: { userId }, select: { id: true } },
        _count: { select: { members: true } },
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
  const isAdmin = userId === adminId;
  const runs = isAdmin || group.ownerId === userId;
  // The same rule as on the server, see lib/group-rights.ts.
  const teaches = isMember && (isAdmin || (group.ownerId === userId && user?.role === "teacher"));
  const [covers, quizzes, extras, pinnedId] = await Promise.all([readCovers([group.id]), teaches && quizzesReady(), teaches && postExtrasReady(), isMember ? pinnedPostOf(group.id) : null]);
  const cover = covers?.get(group.id) ?? null;
  // The pinned post is always first, also when it is old.
  const [pinned, newest] = isMember ? await Promise.all([
    pinnedId ? loadPosts(userId, { groupId: group.id, id: pinnedId }, 1) : [],
    loadPosts(userId, { groupId: group.id, ...(pinnedId ? { id: { not: pinnedId } } : {}) }, 50),
  ]) : [[], []];
  const posts = [...pinned, ...newest];

  // A member can make this one group quiet. The same switch is under Settings, Notifications.
  const muteKind = groupMuteKind(group.id);
  const quiet = isMember && Boolean(await ifReady(() => prisma.notificationMute.findUnique({ where: { userId_kind: { userId, kind: muteKind } }, select: { kind: true } }), null));

  // The person who runs the group may have hidden their picture.
  const owner = hidePicture(await privacyFor(userId, [group.owner.id]), group.owner);

  return (
    <div className="space-y-4">
      <BackLink href="/community/groups" />
      <section className="space-y-2 rounded-lg bg-white p-4 shadow-sm">
        <GroupCover name={group.name} cover={cover} shape="banner" />
        <h1 className="text-page font-semibold wrap-anywhere">{group.name}</h1>
        <div className="group-card-facts">
          <GroupOwner owner={owner} />
          <Bi label={GROUP.members(group._count.members)} />
        </div>
        <p className="wrap-anywhere"><LinkedText text={group.description} links={mayShareLinks({ role: group.owner.role, isAdmin: group.owner.id === adminId })} /></p>
        <JoinGroupButton groupId={group.id} isMember={isMember} isOwner={group.ownerId === userId} />
        <div className="form-actions">
          <ShareButton path={`/community/groups/${group.id}`} title={group.name} label={GROUP.share} />
          {runs && covers && <GroupCoverButton groupId={group.id} cover={cover} />}
        </div>
        {isMember && <NoticeSwitches rows={[{ kind: muteKind, label: { py: "Xiǎozǔ tōngzhī", en: "Notifications from this group" }, on: !quiet }]} />}
      </section>
      {isMember && <AskQuestion groupId={group.id} />}
      {teaches && <GroupTeacherTools groupId={group.id} quizzes={quizzes} pictures={extras} />}
      {!isMember && <p className="rounded-lg bg-amber-50 p-3"><Bi label={{ py: "Jiārù xiǎozǔ hòu kěyǐ kànjiàn hé fābiǎo tiězi.", en: "Join the group to see and post in its feed." }} align="start" /></p>}
      {isMember && posts.length === 0 && <p className="rounded-lg bg-white p-4"><Bi label={{ py: "Zhèlǐ hái méiyǒu tiězi.", en: "No posts in this group yet." }} align="start" /></p>}
      {posts.map((question) => <CommunityPost key={question.id} question={question} currentUserId={userId} currentUserRole={user?.role} learnersCanReply={learnersCanReply} adminId={adminId} blockedIds={blockedIds} canPin={teaches && extras} />)}
    </div>
  );
}
