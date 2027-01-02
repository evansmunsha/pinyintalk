import "server-only";
import { type Cover, readCovers } from "@/lib/group-cover";
import { hidePicture, privacyFor } from "@/lib/privacy";
import prisma from "@/lib/prisma";

// What the card of a group shows, in the list of groups and under a shared quiz.
export type GroupCardData = {
  id: string;
  name: string;
  description: string;
  cover: Cover | null;
  owner: { id: string; name: string; profileImageUrl: string | null };
  members: number;
  posts: number;
  isMember: boolean;
  isOwner: boolean;
};

// The newest groups, or only the ones with these ids.
export async function readGroupCards(viewerId: string, ids?: string[]): Promise<GroupCardData[]> {
  if (ids && ids.length === 0) return [];
  // Every field is named here, so a new column that is not in the database yet cannot stop this page.
  const found = await prisma.communityGroup.findMany({
    where: ids ? { id: { in: ids } } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true, name: true, description: true, ownerId: true,
      owner: { select: { id: true, name: true, profileImageUrl: true } },
      members: { where: { userId: viewerId }, select: { id: true } },
      _count: { select: { members: true, posts: true } },
    },
  });
  // Takes out pictures this viewer may not see.
  const [privacy, covers] = await Promise.all([privacyFor(viewerId, found.map((group) => group.ownerId)), readCovers(found.map((group) => group.id))]);
  return found.map(({ _count, members, ownerId, owner, ...group }) => ({
    ...group, cover: covers?.get(group.id) ?? null, owner: hidePicture(privacy, owner),
    members: _count.members, posts: _count.posts, isMember: members.length > 0, isOwner: ownerId === viewerId,
  }));
}
