import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Bi } from "@/components/Bi";
import { BlockedButton } from "@/components/BlockedButton";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { PrivateChatInviteActions } from "@/components/PrivateChatInviteActions";
import { Pinyin } from "@/components/Pinyin";
import { UserProfileLink } from "@/components/UserProfileLink";
import { lockedIds } from "@/lib/age-lock";
import { getBlockedIds } from "@/lib/community-access";
import { timeAgoLabel } from "@/lib/dates";
import { hidePicture, privacyFor } from "@/lib/privacy";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { PROFILE } from "@/lib/ui-text";

// The inbox: corrections for your posts, chat invitations and accepted chats.
export default async function CommunityInboxPage() {
  const userId = await requireUserId();

  // Nothing of a locked account (under 18) is shown.
  const locked = await lockedIds();
  const [pendingInvites, postCorrections, acceptedInvites] = await Promise.all([
    prisma.directMessageInvitation.findMany({
      where: { recipientId: userId, status: "pending", senderId: { notIn: locked } },
      orderBy: { createdAt: "desc" },
      include: {
        sender: { select: { id: true, name: true, profileImageUrl: true, role: true, nativeSpeaker: true } },
      },
    }),
    prisma.mistakeReport.findMany({
      where: { targetType: "post_owner", targetOwnerId: userId, userId: { notIn: locked } },
      orderBy: { createdAt: "desc" },
      include: { user: { select: { id: true, name: true, profileImageUrl: true } } },
      take: 50,
    }),
    prisma.directMessageInvitation.findMany({
      where: { OR: [{ senderId: userId, status: "accepted" }, { recipientId: userId, status: "accepted" }], senderId: { notIn: locked }, recipientId: { notIn: locked } },
      orderBy: { updatedAt: "desc" },
      include: {
        sender: { select: { id: true, name: true, profileImageUrl: true, role: true, nativeSpeaker: true } },
        recipient: { select: { id: true, name: true, profileImageUrl: true, role: true, nativeSpeaker: true } },
      },
    }),
  ]);

  // The person sees the invitations now, so their lines in the bell are read.
  await prisma.notification.updateMany({ where: { userId, readAt: null, groupKey: { startsWith: "invitation:" } }, data: { readAt: new Date() } }).catch(() => undefined);

  // A chat with a block stays in the list, but it cannot be opened until the block is gone.
  const blockedIds = new Set(await getBlockedIds(userId));
  // A correction can be about a reply. Then the post it answers is opened.
  const replies = await prisma.teacherResponse.findMany({ where: { id: { in: postCorrections.flatMap((item) => item.targetId ?? []) } }, select: { id: true, questionId: true } });
  const postOfReply = new Map(replies.map((reply) => [reply.id, reply.questionId]));
  // Takes out pictures this viewer may not see.
  const privacy = await privacyFor(userId, [
    ...pendingInvites.map((item) => item.senderId),
    ...postCorrections.map((item) => item.user.id),
    ...acceptedInvites.flatMap((item) => [item.senderId, item.recipientId]),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader back="/community" title={{ py: "Shōujiànxiāng", en: "Inbox" }} help={{ py: "Liáotiān yāoqǐng hé duì nǐ tiězi de xiūzhèng", en: "Chat invitations, and corrections of your posts." }} />

      {/* Who may invite this person is a setting, so it is in Settings and not here. */}
      <Link href="/me/settings/people#invite" className="button"><Bi label={{ py: "Shéi kěyǐ yāoqǐng wǒ", en: "Choose who can invite me" }} reportable={false} /></Link>

      <section className="space-y-3">
        <h2 className="text-section font-semibold"><Bi label={{ py: "Tiězi xiūzhèng", en: "Post corrections" }} align="start" /></h2>
        {postCorrections.length === 0 ? (
          <div className="rounded-lg bg-white p-4 text-stone-600 shadow-sm">
            <Bi label={{ py: "Méiyǒu tiězi xiūzhèng.", en: "No post corrections yet." }} align="start" />
          </div>
        ) : postCorrections.map((report) => (
          <article key={report.id} className="space-y-3 rounded-lg bg-white p-4 shadow-sm">
            <UserProfileLink
              userId={report.user.id}
              name={report.user.name}
              imageUrl={hidePicture(privacy, report.user).profileImageUrl}
              size={32}
            />
            <Bi label={timeAgoLabel(report.createdAt)} reportable={false} />
            <div className="rounded-lg bg-stone-50 p-3">
              <p className="mb-1 text-small font-semibold text-stone-500"><Bi label={{ py: "Bèi biāojì de wénzì", en: "Flagged text" }} align="start" /></p>
              <Pinyin text={report.exactText} reportable={false} />
            </div>
            <p className="whitespace-pre-wrap break-words">{report.note}</p>
            <Link
              href={`/community/posts/${encodeURIComponent(postOfReply.get(report.targetId ?? "") ?? report.targetId ?? "")}`}
              className="button"
            >
              <Bi label={{ py: "Chákàn tiězi", en: "View post" }} reportable={false} />
            </Link>
          </article>
        ))}
      </section>

      <section className="space-y-3" id="invitations">
        <h2 className="text-section font-semibold"><Bi label={{ py: "Dài chǔlǐ de yāoqǐng", en: "Pending invitations" }} align="start" /></h2>
        {pendingInvites.length === 0 ? (
          <div className="rounded-lg bg-white p-4 text-stone-600 shadow-sm">
            <Bi label={{ py: "Méiyǒu xīn de yāoqǐng", en: "No new invitations" }} align="start" />
          </div>
        ) : (
          pendingInvites.map((invitation) => (
            <article key={invitation.id} className="space-y-3 rounded-lg bg-white p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <UserProfileLink userId={invitation.sender.id} name={invitation.sender.name} imageUrl={hidePicture(privacy, invitation.sender).profileImageUrl} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CommunityRoleBadge role={invitation.sender.role} nativeSpeaker={invitation.sender.nativeSpeaker} />
                  </div>
                  <div className="mt-1 text-help text-stone-600"><Pinyin text={invitation.message} /></div>
                </div>
              </div>
              <PrivateChatInviteActions invitationId={invitation.id} />
            </article>
          ))
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-section font-semibold"><Bi label={{ py: "Yǐ jiēshòu de liáotiān", en: "Accepted chats" }} align="start" /></h2>
        {acceptedInvites.length === 0 ? (
          <div className="rounded-lg bg-white p-4 text-stone-600 shadow-sm">
            <Bi label={{ py: "Hái méiyǒu liáotiān", en: "No active private chats yet" }} align="start" />
            <Link href="/community/people" className="button mt-3"><Bi label={{ py: "Zhǎo rén liáotiān", en: "Find people to chat with" }} reportable={false} /></Link>
          </div>
        ) : (
          acceptedInvites.map((invitation) => {
            const other = hidePicture(privacy, invitation.senderId === userId ? invitation.recipient : invitation.sender);
            return (
              <article key={invitation.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white p-4 shadow-sm">
                <div className="flex min-w-0 items-center gap-3">
                  <UserProfileLink userId={other.id} name={other.name} imageUrl={other.profileImageUrl} size={38} />
                  <div className="min-w-0">
                    <p className="truncate text-help text-stone-600"><Pinyin text={invitation.message} /></p>
                  </div>
                </div>
                <CommunityRoleBadge role={other.role} nativeSpeaker={other.nativeSpeaker} />
                {blockedIds.has(other.id) ? <BlockedButton label={PROFILE.openChat} /> : <Link href={`/community/messages/${other.id}`} className="button primary">
                  <Bi label={PROFILE.openChat} reportable={false} />
                </Link>}
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
