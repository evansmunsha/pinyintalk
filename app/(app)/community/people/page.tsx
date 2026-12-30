import Link from "next/link";
import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
import { Bi } from "@/components/Bi";
import { BlockedButton } from "@/components/BlockedButton";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { FollowButton } from "@/components/FollowButton";
import { UserProfileLink } from "@/components/UserProfileLink";
import { lockedIds } from "@/lib/age-lock";
import { hidePicture, privacyFor } from "@/lib/privacy";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { FOLLOW_BLOCKED_NOTICE, PRIVATE_PROFILE, T, followerCounts } from "@/lib/ui-text";
import { getAcceptedChatIds, getBlockedIds, getBlockers } from "@/lib/community-access";
import { followStates } from "@/lib/follow";

// The list of other learners. Private chat starts on a person's own profile, not here.
// Private people show only the name, the badge, the picture and one line. Blocked people stay in the list.
export default async function PeoplePage() {
  const me = await requireUserId();
  // Only names are shown. Emails are never exposed.
  const found = await prisma.user.findMany({
    where: { id: { notIn: [me, ...(await lockedIds())] } },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      name: true,
      profileImageUrl: true,
      role: true,
      nativeSpeaker: true,
      _count: { select: { followers: true, following: true } },
    },
  });
  const ids = found.map((person) => person.id);
  const [chatIds, blocked, blockers, privacy, follows] = await Promise.all([getAcceptedChatIds(me, ids), getBlockedIds(me), getBlockers(me), privacyFor(me, ids), followStates(me, ids)]);
  const blockedIds = new Set(blocked);
  const people = found.map((person) => hidePicture(privacy, person));

  return (
    <div className="space-y-4">
      <PageHeader back="/community" title={T.people} help={{ py: "Xiān guānzhù, zài yāoqǐng liáotiān", en: "Follow a person first. Then you can invite them to chat." }} />
      {people.length === 0 && <p className="rounded-lg bg-white p-6 text-center shadow-sm"><Bi label={T.noPeople} /></p>}
      {people.map((p) => (
        <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white p-4 shadow-sm">
          <div className="min-w-0 space-y-2">
            <UserProfileLink userId={p.id} name={p.name} imageUrl={p.profileImageUrl} nameClassName="text-section" />
            <CommunityRoleBadge role={p.role} nativeSpeaker={p.nativeSpeaker} />
            {privacy.limited.has(p.id)
              ? <><Bi label={PRIVATE_PROFILE} reportable={false} />{(follows.get(p.id) ?? "none") === "none" && <Help label={{ py: "Xiān wèn zhège rén", en: "Tap Follow to ask first. The profile opens when this person allows it." }} />}</>
              : <p className="text-help text-stone-500"><Bi label={followerCounts(p._count.followers, p._count.following)} align="start" /></p>}
          </div>
          <div className="flex shrink-0 flex-col gap-2">
            {blockedIds.has(p.id) ? <BlockedButton label={T.follow} notice={blockers.has(p.id) ? FOLLOW_BLOCKED_NOTICE : undefined} /> : (
              <>
                <FollowButton userId={p.id} initial={follows.get(p.id) ?? "none"} />
                {chatIds.has(p.id) && <Link href={`/community/messages/${p.id}`} className="button"><Bi label={T.message} reportable={false} /></Link>}
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
