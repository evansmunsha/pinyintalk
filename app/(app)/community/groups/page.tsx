import { PageHeader } from "@/components/PageHeader";
import { Bi } from "@/components/Bi";
import { CommunityGroupForm } from "@/components/CommunityGroupForm";
import { GroupCard } from "@/components/GroupCard";
import { readGroupCards } from "@/lib/group-cards";
import { coversReady } from "@/lib/group-cover";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

// The list of learning groups. Teachers can start one here.
export default async function CommunityGroupsPage() {
  const userId = await requireUserId();
  const [user, groups, covers] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { role: true } }),
    readGroupCards(userId),
    coversReady(),
  ]);
  return (
    <div className="space-y-4">
      <PageHeader back="/community" title={{ py: "Xuéxí xiǎozǔ", en: "Learning groups" }} help={{ py: "Jiārù xiǎozǔ, yìqǐ xuéxí", en: "A teacher makes a group. Join one to ask and learn together." }} />
      {user?.role === "teacher" && <CommunityGroupForm covers={covers} />}
      {groups.length === 0 && <p className="rounded-lg bg-white p-4"><Bi label={{ py: "Xiànzài hái méiyǒu xiǎozǔ.", en: "There are no groups yet." }} align="start" /></p>}
      {groups.map((group) => <GroupCard key={group.id} group={group} />)}
    </div>
  );
}
