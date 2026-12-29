import "server-only";
import { adminUserId } from "@/lib/admin";
import { getBlockedIds } from "@/lib/community-access";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";

// Private profiles. This is the only place that decides who may see what, so every page follows the same rules:
// - The owner, the admin and followers the owner accepted see everything (accepting is in lib/follow.ts).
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
// Before the database push the two fields do not exist. Then nobody is private.
export async function privacyFor(viewerId: string, personIds: Array<string | null | undefined>): Promise<Privacy> {
  const ids = [...new Set(personIds)].filter((id): id is string => Boolean(id) && id !== viewerId);
  if (ids.length === 0) return NOTHING_HIDDEN;
  const privatePeople = await ifReady(() => prisma.user.findMany({
    where: { id: { in: ids }, privateProfile: true, role: { not: "teacher" } },
    select: { id: true, hidePicture: true },
  }), []);
  // Most people are public, so most pages stop here after one small question to the database.
  if (privatePeople.length === 0) return NOTHING_HIDDEN;

  const [adminId, follows, blockedIds] = await Promise.all([
    adminUserId(),
    prisma.follow.findMany({ where: { followerId: viewerId, followingId: { in: privatePeople.map((person) => person.id) } }, select: { followingId: true } }),
    getBlockedIds(viewerId),
  ]);
  if (viewerId === adminId) return NOTHING_HIDDEN;
  const blocked = new Set(blockedIds);
  const followed = new Set(follows.map((follow) => follow.followingId).filter((id) => !blocked.has(id)));
  const strangers = privatePeople.filter((person) => person.id !== adminId && !followed.has(person.id));
  return {
    limited: new Set(strangers.map((person) => person.id)),
    noPicture: new Set(strangers.filter((person) => person.hidePicture).map((person) => person.id)),
  };
}

// True when following this person needs a request. False for everybody before the database push.
export async function isPrivateProfile(personId: string): Promise<boolean> {
  const row = await ifReady(() => prisma.user.findFirst({ where: { id: personId, privateProfile: true, role: { not: "teacher" } }, select: { id: true } }), null);
  return row !== null && (await adminUserId()) !== personId;
}

// Takes the picture address away on the server when the viewer may not see it.
// The page then shows the first letter of the name, like for a person without a picture.
export function hidePicture<T extends { id: string; profileImageUrl: string | null }>(privacy: Privacy, person: T): T {
  return privacy.noPicture.has(person.id) ? { ...person, profileImageUrl: null } : person;
}

// The two switches of one person. Both are off before the database push.
export async function ownPrivacy(userId: string): Promise<{ privateProfile: boolean; hidePicture: boolean }> {
  const row = await ifReady(() => prisma.user.findUnique({ where: { id: userId }, select: { privateProfile: true, hidePicture: true } }), null);
  return row ?? { privateProfile: false, hidePicture: false };
}
