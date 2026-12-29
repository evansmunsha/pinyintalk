import { notFound } from "next/navigation";
import { AskQuestion } from "@/components/AskQuestion";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { LinkedText } from "@/components/LinkedText";
import { CommunityPost } from "@/components/CommunityPost";
import { JoinGroupButton } from "@/components/JoinGroupButton";
import { UserProfileLink } from "@/components/UserProfileLink";
import { adminUserId } from "@/lib/admin";
import { isSwitchOn } from "@/lib/app-settings";
import { mayShareLinks } from "@/lib/link-permission";
import { PROFILE } from "@/lib/ui-text";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

// One learning group: what it is about, and its posts for members.
export default async function CommunityGroupPage({ params }: { params: Promise<{ groupId: string }> }) {
  const userId = await requireUserId();
  const { groupId } = await params;
  const [group, user, learnersCanReply, adminId] = await Promise.all([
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
  ]);
  if (!group) notFound();
  const isMember = group.members.length > 0;
  const posts = isMember ? await prisma.communityQuestion.findMany({
    where: { groupId: group.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      user: { select: { name: true, profileImageUrl: true, role: true, nativeSpeaker: true } },
      group: { select: { name: true } },
      responses: { orderBy: { createdAt: "asc" }, include: { teacher: { select: { name: true, profileImageUrl: true, role: true, nativeSpeaker: true } } } },
      voiceFeedback: { orderBy: { createdAt: "asc" }, include: { user: { select: { id: true, name: true, profileImageUrl: true, role: true, nativeSpeaker: true } } } },
    },
  }) : [];

  return (
    <div className="space-y-4">
      <BackLink href="/community/groups" />
      <section className="space-y-2 rounded-lg bg-white p-4 shadow-sm">
        <h1 className="text-2xl font-semibold">{group.name}</h1>
        <p><LinkedText text={group.description} links={mayShareLinks({ role: group.owner.role, isAdmin: group.owner.id === adminId })} /></p>
        <div className="flex flex-wrap items-center gap-2 text-sm text-stone-500">
          <UserProfileLink userId={group.owner.id} name={group.owner.name} imageUrl={group.owner.profileImageUrl} size={28} />
          <Bi label={PROFILE.groupTeacher} align="start" />
        </div>
        <JoinGroupButton groupId={group.id} isMember={isMember} />
      </section>
      {isMember && <AskQuestion groupId={group.id} />}
      {!isMember && <p className="rounded-lg bg-amber-50 p-3"><Bi label={{ py: "Jiārù xiǎozǔ hòu kěyǐ kànjiàn hé fābiǎo tiězi.", en: "Join the group to see and post in its feed." }} align="start" /></p>}
      {isMember && posts.length === 0 && <p className="rounded-lg bg-white p-4"><Bi label={{ py: "Zhèlǐ hái méiyǒu tiězi.", en: "No posts in this group yet." }} align="start" /></p>}
      {posts.map((question) => <CommunityPost key={question.id} question={question} currentUserId={userId} currentUserRole={user?.role} learnersCanReply={learnersCanReply} adminId={adminId} />)}
    </div>
  );
}
