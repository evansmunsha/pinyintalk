import "server-only";
import { adminUserId } from "@/lib/admin";
import { getBlockedIds } from "@/lib/community-access";
import prisma from "@/lib/prisma";
import { maySeeFullProfile, notPublicPeople } from "@/lib/profile-visibility";

// Works out for one viewer what to hide of other people. The four choices are in lib/profile-visibility.ts.
// - The owner and the admin see everything. The owner's choice decides who else does.
// - Everybody else sees the name, the badge, the picture and one line. The picture can be hidden too.
// - An age, if the app ever saves one, is a private detail like the country.
// - Teachers and the admin always have a public profile.
// - A follower with a block between the two counts as a stranger until the block is gone.

export type Privacy = {
  /** People whose profile this viewer may not open fully. */
  limited: ReadonlySet<string>;
  /** People whose picture this viewer may not see. */
  noPicture: ReadonlySet<string>;
};

const NOTHING_HIDDEN: Privacy = { limited: new Set(), noPicture: new Set() };

// Works out what to hide from one viewer, for all people on a page at once.
export async function privacyFor(viewerId: string, personIds: Array<string | null | undefined>): Promise<Privacy> {
  const ids = [...new Set(personIds)].filter((id): id is string => Boolean(id) && id !== viewerId);
  const closed = await notPublicPeople(ids);
  if (closed.size === 0) return NOTHING_HIDDEN;

  const closedIds = [...closed.keys()];
  const [adminId, follows, blockedIds] = await Promise.all([
    adminUserId(),
    // Both ways: does the viewer follow them, and do they follow the viewer.
    prisma.follow.findMany({ where: { OR: [{ followerId: viewerId, followingId: { in: closedIds } }, { followerId: { in: closedIds }, followingId: viewerId }] }, select: { followerId: true, followingId: true } }),
    getBlockedIds(viewerId),
  ]);
  if (viewerId === adminId) return NOTHING_HIDDEN;
  const blocked = new Set(blockedIds);
  const iFollow = new Set(follows.filter((follow) => follow.followerId === viewerId).map((follow) => follow.followingId));
  const followMe = new Set(follows.filter((follow) => follow.followingId === viewerId).map((follow) => follow.followerId));
  const limited = closedIds.filter((id) => !maySeeFullProfile({ visibility: closed.get(id)!.visibility, viewerFollows: iFollow.has(id), ownerFollows: followMe.has(id), blocked: blocked.has(id) }));
  return {
    limited: new Set(limited),
    // The switch says "hide my picture from people who do not follow me", so a follower still sees the picture.
    noPicture: new Set(limited.filter((id) => closed.get(id)!.hidePicture && (blocked.has(id) || !iFollow.has(id)))),
  };
}

// Takes the picture address away on the server when the viewer may not see it.
// The page then shows the first letter of the name, like for a person without a picture.
export function hidePicture<T extends { id: string; profileImageUrl: string | null }>(privacy: Privacy, person: T): T {
  return privacy.noPicture.has(person.id) ? { ...person, profileImageUrl: null } : person;
}
