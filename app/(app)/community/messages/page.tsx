import Link from "next/link";
import { Bi } from "@/components/Bi";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { Pinyin } from "@/components/Pinyin";
import { UserProfileLink } from "@/components/UserProfileLink";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { T } from "@/lib/ui-text";

export default async function MessagesPage() {
  const me = await requireUserId();
  const [acceptedInvites, blocks] = await Promise.all([
    prisma.directMessageInvitation.findMany({
      where: { OR: [{ senderId: me, status: "accepted" }, { recipientId: me, status: "accepted" }] },
      select: { senderId: true, recipientId: true },
    }),
    prisma.userBlock.findMany({
      where: { OR: [{ blockerId: me }, { blockedId: me }] },
      select: { blockerId: true, blockedId: true },
    }),
  ]);
  const blockedIds = new Set(blocks.map((block) => block.blockerId === me ? block.blockedId : block.blockerId));
  const chatPartnerIds = [...new Set(acceptedInvites
    .map((invite) => invite.senderId === me ? invite.recipientId : invite.senderId)
    .filter((id) => !blockedIds.has(id)))];
  const recent = chatPartnerIds.length === 0 ? [] : await prisma.directMessage.findMany({
    where: {
      OR: [
        { senderId: me, recipientId: { in: chatPartnerIds } },
        { recipientId: me, senderId: { in: chatPartnerIds } },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      sender: { select: { id: true, name: true, profileImageUrl: true, role: true, nativeSpeaker: true } },
      recipient: { select: { id: true, name: true, profileImageUrl: true, role: true, nativeSpeaker: true } },
    },
  });

  const threads = new Map<string, { id: string; name: string; profileImageUrl: string | null; role: string; nativeSpeaker: boolean; last: string; unread: number }>();
  for (const m of recent) {
    const other = m.senderId === me ? m.recipient : m.sender;
    const t = threads.get(other.id) ?? {
      id: other.id,
      name: other.name,
      profileImageUrl: other.profileImageUrl,
      role: other.role,
      nativeSpeaker: other.nativeSpeaker,
      last: m.text,
      unread: 0,
    };
    if (m.recipientId === me && !m.readAt) t.unread += 1;
    threads.set(other.id, t);
  }

  return (
    <div className="space-y-4">
      <Link href="/community" className="flex min-h-11 items-center text-teal-700">← <Bi label={T.community} className="ml-2" /></Link>
      <h1 className="text-2xl"><Bi label={T.messages} align="start" /></h1>
      {threads.size === 0 && (
        <Link href="/community/people" className="block rounded-2xl bg-white p-6 text-center shadow-sm">
          <Bi label={T.noMessages} />
          <span className="mt-2 block text-teal-700"><Bi label={T.people} /></span>
        </Link>
      )}
      {[...threads.values()].map((t) => (
        <article key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm">
          <div className="min-w-0 flex-1">
            <UserProfileLink userId={t.id} name={t.name} imageUrl={t.profileImageUrl} nameClassName="text-xl" />
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <CommunityRoleBadge role={t.role} nativeSpeaker={t.nativeSpeaker} />
              {t.unread > 0 && <span className="shrink-0 rounded-full bg-teal-600 px-3 py-1 text-sm text-white"><Bi label={T.newBadge} /></span>}
            </div>
            <p className="mt-1 truncate text-stone-600"><Pinyin text={t.last} /></p>
          </div>
          <Link href={`/community/messages/${t.id}`} className="flex min-h-11 items-center justify-center rounded-full border border-stone-300 px-4">
            <Bi label={T.message} reportable={false} />
          </Link>
        </article>
      ))}
    </div>
  );
}
