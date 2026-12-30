import "server-only";
import { lockedIds } from "@/lib/age-lock";
import { getBlockedIds } from "@/lib/community-access";
import { ifReady } from "@/lib/new-tables";
import { notify, removeNotice } from "@/lib/notify";
import prisma from "@/lib/prisma";
import { notPublicPeople } from "@/lib/profile-visibility";

// Following people. A public profile is followed at once. A private profile gets a request, and only the owner can accept it.

// Days a person waits before asking again after a no.
export const ASK_AGAIN_DAYS = 7;
export const REQUESTS_PAGE = "/me/settings/people/requests";

/** "waiting": the request was sent and the owner has not answered. "closed": this person takes no followers ("Only me"). */
export type FollowState = "none" | "waiting" | "following" | "closed";

const requestKey = (requesterId: string) => `follow-request:${requesterId}`;

// The step this viewer is at with each of these people. The Follow button uses it.
export async function followStates(viewerId: string, personIds: string[]): Promise<Map<string, FollowState>> {
  if (personIds.length === 0) return new Map();
  const [follows, requests, notPublic] = await Promise.all([
    prisma.follow.findMany({ where: { followerId: viewerId, followingId: { in: personIds } }, select: { followingId: true } }),
    ifReady(() => prisma.followRequest.findMany({ where: { requesterId: viewerId, ownerId: { in: personIds }, status: "waiting" }, select: { ownerId: true } }), []),
    notPublicPeople(personIds),
  ]);
  const states = new Map<string, FollowState>();
  for (const [id, person] of notPublic) if (person.visibility === "nobody") states.set(id, "closed");
  for (const item of requests) states.set(item.ownerId, "waiting");
  for (const item of follows) states.set(item.followingId, "following");
  return states;
}

// How many people wait for this owner's answer.
export async function waitingRequestCount(ownerId: string): Promise<number> {
  const locked = await lockedIds();
  return ifReady(() => prisma.followRequest.count({ where: { ownerId, status: "waiting", requesterId: { notIn: locked } } }), 0);
}

// Saves a request to follow a private profile and tells the owner. It gives the message to show, or null when all is fine.
export async function askToFollow(requesterId: string, ownerId: string): Promise<string | null> {
  const pair = { requesterId_ownerId: { requesterId, ownerId } };
  const old = await prisma.followRequest.findUnique({ where: pair, select: { status: true, answeredAt: true } });
  if (old?.status === "waiting") return null;
  const again = old?.answeredAt ? new Date(old.answeredAt.getTime() + ASK_AGAIN_DAYS * 86_400_000) : null;
  if (again && again > new Date()) return `You can ask this person again after ${again.toLocaleDateString("en", { day: "numeric", month: "long" })}.`;
  const waiting = { status: "waiting", createdAt: new Date(), answeredAt: null };
  await prisma.followRequest.upsert({ where: pair, create: { requesterId, ownerId, ...waiting }, update: waiting, select: { id: true } });
  const person = await prisma.user.findUnique({ where: { id: requesterId }, select: { name: true } });
  await notify({ userId: ownerId, type: "follow_request", kind: "follow_request", key: requestKey(requesterId), message: `${person?.name ?? "Someone"} wants to follow you.`, link: REQUESTS_PAGE });
  return null;
}

// Takes a waiting request back. True when there was one.
export async function cancelRequest(requesterId: string, ownerId: string): Promise<boolean> {
  const removed = await ifReady(() => prisma.followRequest.deleteMany({ where: { requesterId, ownerId, status: "waiting" } }), { count: 0 });
  await removeNotice(ownerId, requestKey(requesterId));
  return removed.count > 0;
}

// A no. The person is not told. The row stays only to remember the 7 days.
export async function declineRequest(ownerId: string, requesterId: string): Promise<boolean> {
  const changed = await prisma.followRequest.updateMany({ where: { ownerId, requesterId, status: "waiting" }, data: { status: "declined", answeredAt: new Date() } });
  await removeNotice(ownerId, requestKey(requesterId));
  return changed.count > 0;
}

// Accepts one request, or all waiting requests when no person is given (the profile became public).
// It gives the number of accepted people. People with a block are left out.
export async function acceptRequests(ownerId: string, requesterId?: string): Promise<number> {
  const [waiting, blocked] = await Promise.all([
    ifReady(() => prisma.followRequest.findMany({ where: { ownerId, status: "waiting", ...(requesterId ? { requesterId } : {}) }, select: { requesterId: true } }), []),
    getBlockedIds(ownerId),
  ]);
  const ids = waiting.map((item) => item.requesterId).filter((id) => !blocked.includes(id));
  if (ids.length === 0) return 0;
  const accepted = await prisma.$transaction(async (tx) => {
    // The rows are locked and read again, so a request that was cancelled a moment ago does not make a follower.
    const still: string[] = [];
    for (const id of ids) {
      const removed = await tx.followRequest.deleteMany({ where: { ownerId, requesterId: id, status: "waiting" } });
      if (removed.count) still.push(id);
    }
    if (still.length) await tx.follow.createMany({ data: still.map((id) => ({ followerId: id, followingId: ownerId })), skipDuplicates: true });
    return still;
  });
  if (accepted.length === 0) return 0;
  const owner = await prisma.user.findUnique({ where: { id: ownerId }, select: { name: true } });
  for (const id of accepted) {
    await notify({ userId: id, type: "follow_accepted", kind: "follow_accepted", key: `follow-accepted:${ownerId}`, message: `Your request was accepted. You now follow ${owner?.name ?? "this person"}.`, link: `/people/${ownerId}` });
    await removeNotice(ownerId, requestKey(id));
  }
  return accepted.length;
}

// Used by a block: nobody follows the other any more, and nothing waits between the two.
export async function removeFollowsBetween(first: string, second: string): Promise<void> {
  await prisma.follow.deleteMany({ where: { OR: [{ followerId: first, followingId: second }, { followerId: second, followingId: first }] } });
  await ifReady(() => prisma.followRequest.deleteMany({ where: { OR: [{ requesterId: first, ownerId: second }, { requesterId: second, ownerId: first }] } }), null);
  await Promise.all([removeNotice(first, requestKey(second)), removeNotice(second, requestKey(first))]);
}
