import { notFound } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { ChatMenu } from "@/components/ChatMenu";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { DirectThread } from "@/components/DirectThread";
import { FollowButton } from "@/components/FollowButton";
import { ProfileBlockButton } from "@/components/ProfileBlockButton";
import { UserProfileLink } from "@/components/UserProfileLink";
import { adminUserId } from "@/lib/admin";
import { lockedIds } from "@/lib/age-lock";
import { followStates } from "@/lib/follow";
import { mayShareLinks } from "@/lib/link-permission";
import { messageKey } from "@/lib/notification-kinds";
import { hidePicture, privacyFor } from "@/lib/privacy";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { voiceMessageSeconds } from "@/lib/voice-message";

// A private chat with one person. It opens only after an accepted invitation.
export default async function ThreadPage({ params }: { params: Promise<{ userId: string }> }) {
  const me = await requireUserId();
  const { userId: otherId } = await params;
  if (otherId === me || (await lockedIds()).includes(otherId)) notFound();

  const found = await prisma.user.findUnique({ where: { id: otherId }, select: { id: true, name: true, profileImageUrl: true, role: true, nativeSpeaker: true } });
  if (!found) notFound();
  // The picture may be hidden from people who do not follow.
  const other = hidePicture(await privacyFor(me, [found.id]), found);

  const [followState, acceptedInvite, pendingInvite, blocks] = await Promise.all([
    followStates(me, [other.id]).then((states) => states.get(other.id) ?? "none"),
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
    prisma.userBlock.findMany({
      where: { OR: [{ blockerId: me, blockedId: other.id }, { blockerId: other.id, blockedId: me }] },
      select: { blockerId: true },
    }),
  ]);
  // A block in either direction closes the chat. Only the person who made it can remove it.
  const blocked = blocks.length > 0;
  const blockedByMe = blocks.some((block) => block.blockerId === me);
  if (acceptedInvite && !blocked) {
    await Promise.all([
      prisma.directMessage.updateMany({ where: { senderId: other.id, recipientId: me, readAt: null }, data: { readAt: new Date() } }),
      // The line in the bell about these messages is read too.
      prisma.notification.updateMany({ where: { userId: me, groupKey: messageKey(other.id), readAt: null }, data: { readAt: new Date() } }),
    ]);
  }
  // The newest 300 messages, and then the oldest of them first.
  const messages = acceptedInvite && !blocked ? (await prisma.directMessage.findMany({
    where: { OR: [{ senderId: me, recipientId: other.id }, { senderId: other.id, recipientId: me }] },
    orderBy: { createdAt: "desc" },
    take: 300,
    include: { sender: { select: { name: true, profileImageUrl: true, role: true, nativeSpeaker: true } } },
  })).reverse() : [];
  const follows = followState === "following";
  const adminId = await adminUserId();

  return (
    <section className="chat-page">
      {/* One slim row: back, who it is, and the three dots with Follow, Block and Report. */}
      <div className="chat-head">
        <BackLink href="/community/messages" />
        <UserProfileLink userId={other.id} name={other.name} imageUrl={other.profileImageUrl} size={36} className="chat-head-person" nameClassName="chat-head-name" />
        <span className="chat-new-words"><CommunityRoleBadge role={other.role} nativeSpeaker={other.nativeSpeaker} single reportable={false} /></span>
        <ChatMenu>
          {!blocked && <FollowButton userId={other.id} initial={followState} />}
          <ProfileBlockButton userId={other.id} initialBlocked={blockedByMe} />
        </ChatMenu>
      </div>
      {blocked ? (
        <p role="status" className="rounded-lg bg-amber-50 p-3 text-amber-900"><Bi label={{ py: "Zhège sīrén liáotiān xiànzài wúfǎ shǐyòng.", en: "This private chat is unavailable because one of you has blocked the other." }} align="start" /></p>
      ) : acceptedInvite ? (
        <DirectThread
          recipientId={other.id}
          canSend
          messages={messages.map((m) => ({ id: m.id, senderId: m.senderId, mine: m.senderId === me, text: m.text, createdAt: m.createdAt.toISOString(), senderName: m.sender.name, senderImageUrl: m.senderId === other.id ? other.profileImageUrl : m.sender.profileImageUrl, senderRole: m.sender.role, senderNativeSpeaker: m.sender.nativeSpeaker, hasVoiceNote: !!m.voiceNoteUrl, seconds: voiceMessageSeconds(m.voiceNoteUrl), links: mayShareLinks({ role: m.sender.role, isAdmin: m.senderId === adminId }) }))}
        >
          <p className="rounded-lg bg-amber-50 p-3 text-amber-900"><Bi label={{ py: "Sīrén liáotiān. Bú yào fā qián, mìmǎ huò gèrén xìnxī.", en: "Private chat. Never send money, passwords, or personal details." }} align="start" /></p>
        </DirectThread>
      ) : pendingInvite ? (
        <p role="status" className="rounded-lg bg-amber-50 p-3 text-amber-900"><Bi label={{ py: "Yāoqǐng hái zài děngdài jiēshòu.", en: "This invitation is waiting for acceptance. The private chat will open after it is accepted." }} align="start" /></p>
      ) : (
        <p role="status" className="rounded-lg bg-amber-50 p-3 text-amber-900"><Bi label={{ py: follows ? "Qǐng xiān fāsòng yāoqǐng, ránhòu děngdài jiēshòu." : "Qǐng xiān guānzhù zhège rén, ránhòu fāsòng yāoqǐng.", en: follows ? "Send a private-chat invitation and wait for acceptance before chatting." : "Follow this learner, then send a private-chat invitation and wait for acceptance." }} align="start" /></p>
      )}
    </section>
  );
}
