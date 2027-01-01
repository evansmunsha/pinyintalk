import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Bi } from "@/components/Bi";
import { PinyinText } from "@/components/PinyinText";
import { CommunityGroupForm } from "@/components/CommunityGroupForm";
import { JoinGroupButton } from "@/components/JoinGroupButton";
import { UserProfileLink } from "@/components/UserProfileLink";
import { hidePicture, privacyFor } from "@/lib/privacy";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { PROFILE } from "@/lib/ui-text";

// The list of learning groups. Teachers can start one here.
export default async function CommunityGroupsPage() {
  const userId = await requireUserId();
  const [user, found] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { role: true } }),
    prisma.communityGroup.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        owner: { select: { id: true, name: true, profileImageUrl: true, role: true, nativeSpeaker: true } },
        members: { where: { userId }, select: { id: true } },
        _count: { select: { members: true, posts: true } },
      },
    }),
  ]);
  // Takes out pictures this viewer may not see.
  const privacy = await privacyFor(userId, found.map((group) => group.owner.id));
  const groups = found.map((group) => ({ ...group, owner: hidePicture(privacy, group.owner) }));
  return (
    <div className="space-y-4">
      <PageHeader back="/community" title={{ py: "Xuéxí xiǎozǔ", en: "Learning groups" }} help={{ py: "Jiārù xiǎozǔ, yìqǐ xuéxí", en: "A teacher makes a group. Join one to ask and learn together." }} />
      {user?.role === "teacher" && <CommunityGroupForm />}
      {groups.length === 0 && <p className="rounded-lg bg-white p-4"><Bi label={{ py: "Xiànzài hái méiyǒu xiǎozǔ.", en: "There are no groups yet." }} align="start" /></p>}
      {groups.map((group) => (
        <article key={group.id} className="space-y-3 rounded-lg bg-white p-4 shadow-sm">
          <Link href={`/community/groups/${group.id}`} className="block">
            <h3 className="text-section font-semibold">{group.name}</h3>
            <p className="mt-1 text-stone-700"><PinyinText text={group.description} /></p>
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-help text-stone-500">
            <UserProfileLink userId={group.owner.id} name={group.owner.name} imageUrl={group.owner.profileImageUrl} size={28} />
            <Bi label={PROFILE.groupStats(group._count.members, group._count.posts)} align="start" />
          </div>
          <JoinGroupButton groupId={group.id} isMember={group.members.length > 0} isOwner={group.ownerId === userId} />
        </article>
      ))}
    </div>
  );
}
