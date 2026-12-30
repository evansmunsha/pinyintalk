import { Bi } from "@/components/Bi";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { FollowRequestButtons } from "@/components/FollowRequestButtons";
import { PageHeader } from "@/components/PageHeader";
import { UserProfileLink } from "@/components/UserProfileLink";
import { lockedIds } from "@/lib/age-lock";
import { ifReady } from "@/lib/new-tables";
import { hidePicture, privacyFor } from "@/lib/privacy";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

// People who want to follow this person's private profile, newest first. Opened from Settings and from the notification.
export default async function FollowRequestsPage() {
  const userId = await requireUserId();
  const locked = await lockedIds();
  const requests = await ifReady(() => prisma.followRequest.findMany({
    where: { ownerId: userId, status: "waiting", requesterId: { notIn: locked } },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { id: true, requester: { select: { id: true, name: true, profileImageUrl: true, role: true, nativeSpeaker: true } } },
  }), []);
  // A person who asks can have a hidden picture too.
  const privacy = await privacyFor(userId, requests.map((item) => item.requester.id));

  return (
    <section className="stack-page">
      <PageHeader back="/me/settings/people" title={{ py: "Guānzhù qǐngqiú", en: "Follow requests" }} help={{ py: "Jiēshòu: tā kěyǐ kàn nǐ de zīliào. Jùjué: tā bú huì zhīdào", en: "Accept: this person can see your profile. Decline: they are not told, and can ask again after 7 days." }} />
      {requests.length === 0 && <div className="card"><Bi label={{ py: "Méiyǒu guānzhù qǐngqiú", en: "Nobody is waiting. New requests will appear here." }} reportable={false} /></div>}
      {requests.map(({ id, requester }) => (
        <article key={id} className="card form-stack">
          <div className="post-card-author">
            <UserProfileLink userId={requester.id} name={requester.name} imageUrl={hidePicture(privacy, requester).profileImageUrl} size={44} />
            <CommunityRoleBadge role={requester.role} nativeSpeaker={requester.nativeSpeaker} single reportable={false} />
          </div>
          <FollowRequestButtons requesterId={requester.id} />
        </article>
      ))}
    </section>
  );
}
