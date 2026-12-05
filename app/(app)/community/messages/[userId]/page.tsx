import Link from "next/link";
import { notFound } from "next/navigation";
import { Bi } from "@/components/Bi";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { DirectThread } from "@/components/DirectThread";
import { FollowButton } from "@/components/FollowButton";
import { PrivateThreadModeration } from "@/components/PrivateThreadModeration";
import { UserProfileLink } from "@/components/UserProfileLink";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { T } from "@/lib/ui-text";
import { hasBlockBetweenUsers } from "@/lib/community-access";

export default async function ThreadPage({ params }: { params: Promise<{ userId: string }> }) {
  const me = await requireUserId();
  const { userId: otherId } = await params;
  if (otherId === me) notFound();

  const other = await prisma.user.findUnique({ where: { id: otherId }, select: { id: true, name: true, profileImageUrl: true, role: true, nativeSpeaker: true } });
  if (!other) notFound();

  const [follows, acceptedInvite, pendingInvite, blocked] = await Promise.all([
    prisma.follow.findUnique({ where: { followerId_followingId: { followerId: me, followingId: other.id } }, select: { id: true } }),
    prisma.directMessageInvitation.findFirst({
      where: {
        OR: [
          { senderId: me, recipientId: other.id, status: "accepted" },
          { senderId: other.id, recipientId: me, status: "accepted" },
        ],
      },
      select: { id: true },
    }),
    prisma.directMessageInvitation.findFirst({
      where: {
        OR: [
          { senderId: me, recipientId: other.id, status: "pending" },
          { senderId: other.id, recipientId: me, status: "pending" },
        ],
      },
      select: { id: true },
    }),
    hasBlockBetweenUsers(me, other.id),
  ]);
  if (acceptedInvite && !blocked) {
    await prisma.directMessage.updateMany({ where: { senderId: other.id, recipientId: me, readAt: null }, data: { readAt: new Date() } });
  }
  const messages = acceptedInvite && !blocked ? await prisma.directMessage.findMany({
    where: { OR: [{ senderId: me, recipientId: other.id }, { senderId: other.id, recipientId: me }] },
    orderBy: { createdAt: "asc" },
    take: 300,
    include: { sender: { select: { name: true, profileImageUrl: true, role: true, nativeSpeaker: true } } },
  }) : [];

  return (
    <div className="space-y-4">
      <Link href="/community/messages" className="flex min-h-11 items-center text-teal-700">← <Bi label={T.messages} className="ml-2" /></Link>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <UserProfileLink userId={other.id} name={other.name} imageUrl={other.profileImageUrl} size={48} nameClassName="text-2xl" />
          <div className="min-w-0">
          <p className="mt-1"><span className="sr-only">{other.name} </span><span className="inline-block"><CommunityRoleBadge role={other.role} nativeSpeaker={other.nativeSpeaker} /></span></p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <FollowButton userId={other.id} initial={!!follows} />
          <PrivateThreadModeration targetUserId={other.id} />
        </div>
      </div>
      <p className="rounded-xl bg-amber-50 p-3 text-amber-900"><Bi label={{ py: "sīxiàng liáotiān. bù yào fā xiǎoxī, mìmǎ, huò jiāzhù jìzhě de xìnxī.", en: "Private chat. Never send money, passwords, or personal details." }} align="start" /></p>
      {blocked ? (
        <p role="status" className="rounded-xl bg-amber-50 p-3 text-amber-900"><Bi label={{ py: "zhège sīliáotiān xiànzài wúfǎ shǐyòng.", en: "This private chat is unavailable because one of you has blocked the other." }} align="start" /></p>
      ) : acceptedInvite ? (
        <DirectThread
          recipientId={other.id}
          canSend
          messages={messages.map((m) => ({ id: m.id, senderId: m.senderId, mine: m.senderId === me, text: m.text, createdAt: m.createdAt.toISOString(), senderName: m.sender.name, senderImageUrl: m.sender.profileImageUrl, senderRole: m.sender.role, senderNativeSpeaker: m.sender.nativeSpeaker, hasVoiceNote: !!m.voiceNoteUrl }))}
        />
      ) : pendingInvite ? (
        <p role="status" className="rounded-xl bg-amber-50 p-3 text-amber-900"><Bi label={{ py: "yāoqǐng hái zài děngdài jiēshòu.", en: "This invitation is waiting for acceptance. The private chat will open after it is accepted." }} align="start" /></p>
      ) : (
        <p role="status" className="rounded-xl bg-amber-50 p-3 text-amber-900"><Bi label={{ py: follows ? "qǐng xiān fā sòng sīliáotiān yāoqǐng, bìng děngdài jiēshòu." : "qǐng xiān guānzhù zhège xuéxízhě, ránhòu fā sòng yāoqǐng.", en: follows ? "Send a private-chat invitation and wait for acceptance before chatting." : "Follow this learner, then send a private-chat invitation and wait for acceptance." }} align="start" /></p>
      )}
    </div>
  );
}
