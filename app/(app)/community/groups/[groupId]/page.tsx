import Link from "next/link";
import { notFound } from "next/navigation";
import { AskQuestion } from "@/components/AskQuestion";
import { Bi } from "@/components/Bi";
import { PinyinText } from "@/components/PinyinText";
import { CommunityPost } from "@/components/CommunityPost";
import { JoinGroupButton } from "@/components/JoinGroupButton";
import { UserProfileLink } from "@/components/UserProfileLink";
import { getPrivateChatStatuses } from "@/lib/community-access";
import { PROFILE } from "@/lib/ui-text";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

export default async function CommunityGroupPage({ params }: { params: Promise<{ groupId: string }> }) {
  const userId = await requireUserId();
  const { groupId } = await params;
  const [group, user] = await Promise.all([
    prisma.communityGroup.findUnique({
      where: { id: groupId },
      include: {
        owner: { select: { id: true, name: true, profileImageUrl: true } },
        members: { where: { userId }, select: { id: true } },
      },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { role: true } }),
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
  const chatStatuses = await getPrivateChatStatuses(userId, posts.flatMap((question) => [
    question.userId,
    ...question.responses.flatMap((response) => response.teacherId ? [response.teacherId] : []),
  ]));

  return (
    <div className="space-y-4">
      <Link href="/community/groups" className="flex min-h-11 items-center text-teal-700">← <Bi label={{ py: "xuéxí xiǎozǔ", en: "Learning groups" }} className="ml-2" /></Link>
      <section className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
        <h1 className="text-2xl font-semibold">{group.name}</h1>
        <p><PinyinText text={group.description} /></p>
        <div className="flex flex-wrap items-center gap-2 text-sm text-stone-500">
          <UserProfileLink userId={group.owner.id} name={group.owner.name} imageUrl={group.owner.profileImageUrl} size={28} />
          <Bi label={PROFILE.groupTeacher} align="start" />
        </div>
        <JoinGroupButton groupId={group.id} isMember={isMember} />
      </section>
      {isMember && <AskQuestion groupId={group.id} />}
      {!isMember && <p className="rounded-xl bg-amber-50 p-3"><Bi label={{ py: "jiārù xiǎozǔ hòu kěyǐ kànjiàn hé fābiǎo tiězi.", en: "Join the group to see and post in its feed." }} align="start" /></p>}
      {isMember && posts.length === 0 && <p className="rounded-xl bg-white p-4"><Bi label={{ py: "zhèlǐ hái méiyǒu tiězi.", en: "No posts in this group yet." }} align="start" /></p>}
      {posts.map((question) => <CommunityPost key={question.id} question={question} currentUserId={userId} canReply={user?.role === "teacher"} chatStatuses={chatStatuses} />)}
    </div>
  );
}
