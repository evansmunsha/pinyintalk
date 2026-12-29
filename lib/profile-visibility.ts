import "server-only";
import { adminUserId } from "@/lib/admin";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";

// Who can see a full profile. This is the only place that knows the four choices. lib/privacy.ts and lib/follow.ts use it,
// and every page and server route uses those two.
//
// The old field User.privateProfile still says "public or not", so everything works before the database push.
// The new table ProfileVisibility only says more about a profile that is not public. No row there means "followers".

export const VISIBILITIES = ["everyone", "followers", "following", "nobody"] as const;
/** everyone: public. followers: followers the owner accepted. following: people the owner follows. nobody: only the owner. */
export type Visibility = (typeof VISIBILITIES)[number];
export type NotPublic = { visibility: Exclude<Visibility, "everyone">; hidePicture: boolean };

// The people among these whose profile is not public. Teachers and the admin always have a public profile, so they are never here.
export async function notPublicPeople(personIds: string[]): Promise<Map<string, NotPublic>> {
  if (personIds.length === 0) return new Map();
  // Before the push of the old fields nobody is private.
  const people = await ifReady(() => prisma.user.findMany({
    where: { id: { in: personIds }, privateProfile: true, role: { not: "teacher" } },
    select: { id: true, hidePicture: true },
  }), []);
  // Most people are public, so most pages stop here after one small question to the database.
  if (people.length === 0) return new Map();
  const [adminId, rows] = await Promise.all([
    adminUserId(),
    ifReady(() => prisma.profileVisibility.findMany({ where: { userId: { in: people.map((person) => person.id) } }, select: { userId: true, visibility: true } }), []),
  ]);
  const chosen = new Map(rows.map((row) => [row.userId, row.visibility] as const));
  return new Map(people.filter((person) => person.id !== adminId).map((person) => {
    const choice = chosen.get(person.id);
    return [person.id, { visibility: choice === "following" || choice === "nobody" ? choice : "followers", hidePicture: person.hidePicture }] as const;
  }));
}

/** The rule itself. A block between the two always closes the profile. The owner and the admin are checked before this. */
export function maySeeFullProfile({ visibility, viewerFollows, ownerFollows, blocked }: { visibility: Visibility; viewerFollows: boolean; ownerFollows: boolean; blocked: boolean }): boolean {
  if (visibility === "everyone") return true;
  if (blocked) return false;
  if (visibility === "followers") return viewerFollows;
  return visibility === "following" && ownerFollows;
}

/** The choice that counts for one person. Teachers and the admin are always "everyone". */
export async function visibilityOf(personId: string): Promise<Visibility> {
  return (await notPublicPeople([personId])).get(personId)?.visibility ?? "everyone";
}

/** What one person chose in Settings. "ready" is false before the database push: then only the first two choices can be saved. */
export async function ownVisibility(userId: string): Promise<{ visibility: Visibility; hidePicture: boolean; ready: boolean }> {
  const [user, row] = await Promise.all([
    ifReady(() => prisma.user.findUnique({ where: { id: userId }, select: { privateProfile: true, hidePicture: true } }), null),
    ifReady(async () => ({ choice: (await prisma.profileVisibility.findUnique({ where: { userId }, select: { visibility: true } }))?.visibility }), null),
  ]);
  const choice = row?.choice;
  const visibility: Visibility = !user?.privateProfile ? "everyone" : choice === "following" || choice === "nobody" ? choice : "followers";
  return { visibility, hidePicture: user?.hidePicture ?? false, ready: row !== null };
}

// Saves the choice. The new table is written first: when it is missing, nothing at all changes.
export async function saveVisibility(userId: string, visibility: Visibility, hidePicture: boolean): Promise<void> {
  const write = () => prisma.profileVisibility.upsert({ where: { userId }, create: { userId, visibility }, update: { visibility }, select: { userId: true } });
  if (visibility === "following" || visibility === "nobody") await write();
  else await ifReady(write, null);
  await prisma.user.update({ where: { id: userId }, data: { privateProfile: visibility !== "everyone", hidePicture }, select: { id: true } });
}
