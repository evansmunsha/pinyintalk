import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Bi } from "@/components/Bi";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { Pinyin } from "@/components/Pinyin";
import { UserProfileLink } from "@/components/UserProfileLink";
import { getBlockedIds } from "@/lib/community-access";
import { lockedIds } from "@/lib/age-lock";
import { hidePicture, privacyFor } from "@/lib/privacy";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { T } from "@/lib/ui-text";

const NO_MESSAGE_YET = { py: "Hái méiyǒu xiāoxi", en: "No message yet" };

// All private chats, newest first. A chat with no message yet is in the list too, at the end.
export default async function MessagesPage() {
  const me = await requireUserId();
  const [acceptedInvites, blocked, locked] = await Promise.all([
    prisma.directMessageInvitation.findMany({
      where: { OR: [{ senderId: me, status: "accepted" }, { recipientId: me, status: "accepted" }] },
      orderBy: { updatedAt: "desc" },
      select: { senderId: true, recipientId: true },
    }),
    getBlockedIds(me),
    lockedIds(),
  ]);
  const blockedIds = new Set([...blocked, ...locked]);
  const partnerIds = [...new Set(acceptedInvites
    .map((invite) => invite.senderId === me ? invite.recipientId : invite.senderId)
    .filter((id) => !blockedIds.has(id)))];
  const between = (partners: string[]) => ({ OR: [{ senderId: me, recipientId: { in: partners } }, { recipientId: me, senderId: { in: partners } }] });
  const message = { senderId: true, recipientId: true, text: true, voiceNoteUrl: true, createdAt: true } as const;
  const [people, recent, unread, privacy] = await Promise.all([
    prisma.user.findMany({ where: { id: { in: partnerIds } }, select: { id: true, name: true, profileImageUrl: true, role: true, nativeSpeaker: true } }),
    prisma.directMessage.findMany({ where: between(partnerIds), orderBy: { createdAt: "desc" }, take: 200, select: message }),
    prisma.directMessage.groupBy({ by: ["senderId"], where: { recipientId: me, senderId: { in: partnerIds }, readAt: null }, _count: { _all: true } }),
    privacyFor(me, partnerIds),
  ]);

  // The newest message of each chat. The first one found is the newest.
  const last = new Map<string, { text: string; voiceNoteUrl: string | null; createdAt: Date }>();
  const remember = (item: (typeof recent)[number]) => {
    const other = item.senderId === me ? item.recipientId : item.senderId;
    if (!last.has(other)) last.set(other, item);
  };
  recent.forEach(remember);
  // An old chat can be older than the newest 200 messages. Then its last message is read by itself.
  if (recent.length === 200) {
    const missing = partnerIds.filter((id) => !last.has(id));
    const older = await Promise.all(missing.map((id) => prisma.directMessage.findFirst({ where: between([id]), orderBy: { createdAt: "desc" }, select: message })));
    older.forEach((item) => { if (item) remember(item); });
  }
  const unreadFrom = new Set(unread.map((item) => item.senderId));
  const byId = new Map(people.map((person) => [person.id, hidePicture(privacy, person)]));
  const threads = partnerIds
    .flatMap((id) => {
      const person = byId.get(id);
      return person ? [{ ...person, last: last.get(id) ?? null, unread: unreadFrom.has(id) }] : [];
    })
    .sort((a, b) => (b.last?.createdAt.getTime() ?? 0) - (a.last?.createdAt.getTime() ?? 0));

  return (
    <div className="space-y-4">
      <PageHeader back="/community" title={T.messages} help={{ py: "Nǐ de sīrén liáotiān", en: "Your private chats. A chat opens when an invitation is accepted." }} />
      {threads.length === 0 && (
        <Link href="/community/people" className="block rounded-lg bg-white p-6 text-center shadow-sm">
          <Bi label={T.noMessages} />
          <span className="mt-2 block text-teal-700"><Bi label={T.people} reportable={false} /></span>
        </Link>
      )}
      {threads.map((t) => (
        <article key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white p-4 shadow-sm">
          <div className="min-w-0 flex-1">
            <UserProfileLink userId={t.id} name={t.name} imageUrl={t.profileImageUrl} nameClassName="text-section" />
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <CommunityRoleBadge role={t.role} nativeSpeaker={t.nativeSpeaker} />
              {t.unread && <span className="shrink-0 rounded-lg bg-teal-600 px-3 py-1 text-help text-white"><Bi label={T.newBadge} /></span>}
            </div>
            {/* A message with only a voice note has no words. A deleted one has nothing. */}
            {t.last?.text ? <p className="mt-1 truncate text-stone-600"><Pinyin text={t.last.text} reportable={false} /></p> : <div className="mt-1"><Bi label={!t.last ? NO_MESSAGE_YET : t.last.voiceNoteUrl ? { py: "Yǔyīn xiāoxi", en: "Voice message" } : { py: "Xiāoxi yǐ shānchú", en: "Message deleted" }} reportable={false} /></div>}
          </div>
          <Link href={`/community/messages/${t.id}`} className="button">
            <Bi label={T.message} reportable={false} />
          </Link>
        </article>
      ))}
    </div>
  );
}
