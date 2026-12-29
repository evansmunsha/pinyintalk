import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { FollowRequestButtons } from "@/components/FollowRequestButtons";
import { UserProfileLink } from "@/components/UserProfileLink";
import { ifReady } from "@/lib/new-tables";
import { hidePicture, privacyFor } from "@/lib/privacy";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

// People who want to follow this person's private profile, newest first. Opened from Settings and from the notification.
export default async function FollowRequestsPage() {
  const userId = await requireUserId();
  const requests = await ifReady(() => prisma.followRequest.findMany({
    where: { ownerId: userId, status: "waiting" },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { id: true, requester: { select: { id: true, name: true, profileImageUrl: true, role: true, nativeSpeaker: true } } },
  }), []);
  // A person who asks can have a hidden picture too.
  const privacy = await privacyFor(userId, requests.map((item) => item.requester.id));

  return (
    <section className="stack-page">
      <BackLink href="/me/settings/people" />
      <h1><Bi label={{ py: "Guānzhù qǐngqiú", en: "Follow requests" }} /></h1>
      <p className="form-help">These people want to see your private profile. If you decline, they are not told. They can ask again after 7 days.</p>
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
