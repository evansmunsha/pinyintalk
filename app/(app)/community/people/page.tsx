import Link from "next/link";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { BlockedButton } from "@/components/BlockedButton";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { FollowButton } from "@/components/FollowButton";
import { UserProfileLink } from "@/components/UserProfileLink";
import { hidePicture, privacyFor } from "@/lib/privacy";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { PRIVATE_PROFILE, T, followerCounts } from "@/lib/ui-text";
import { getAcceptedChatIds, getBlockedIds } from "@/lib/community-access";

// The list of other learners. Private chat starts on a person's own profile, not here.
// Private people show only the name, the picture and one line. Blocked people stay in the list.
export default async function PeoplePage() {
  const me = await requireUserId();
  // Only names are shown. Emails are never exposed.
  const found = await prisma.user.findMany({
    where: { id: { not: me } },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      name: true,
      profileImageUrl: true,
      role: true,
      nativeSpeaker: true,
      _count: { select: { followers: true, following: true } },
      followers: { where: { followerId: me }, select: { id: true } },
    },
  });
  const ids = found.map((person) => person.id);
  const [chatIds, blocked, privacy] = await Promise.all([getAcceptedChatIds(me, ids), getBlockedIds(me), privacyFor(me, ids)]);
  const blockedIds = new Set(blocked);
  const people = found.map((person) => hidePicture(privacy, person));

  return (
    <div className="space-y-4">
      <BackLink href="/community" />
      <h1 className="text-2xl"><Bi label={T.people} align="start" /></h1>
      {people.length === 0 && <p className="rounded-lg bg-white p-6 text-center shadow-sm"><Bi label={T.noPeople} /></p>}
      {people.map((p) => (
        <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white p-4 shadow-sm">
          <div className="min-w-0 space-y-2">
            <UserProfileLink userId={p.id} name={p.name} imageUrl={p.profileImageUrl} nameClassName="text-xl" />
            {privacy.limited.has(p.id) ? (
              <Bi label={PRIVATE_PROFILE} reportable={false} />
            ) : (
              <>
                <CommunityRoleBadge role={p.role} nativeSpeaker={p.nativeSpeaker} />
                <p className="text-sm text-stone-500"><Bi label={followerCounts(p._count.followers, p._count.following)} align="start" /></p>
              </>
            )}
          </div>
          <div className="flex shrink-0 flex-col gap-2">
            {blockedIds.has(p.id) ? <BlockedButton label={T.follow} /> : (
              <>
                <FollowButton userId={p.id} initial={p.followers.length > 0} />
                {chatIds.has(p.id) && <Link href={`/community/messages/${p.id}`} className="button"><Bi label={T.message} reportable={false} /></Link>}
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
