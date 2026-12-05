import prisma from "@/lib/prisma";

export type PrivateChatStatus = "pending" | "accepted";

export async function hasBlockBetweenUsers(firstUserId: string, secondUserId: string) {
  const block = await prisma.userBlock.findFirst({
    where: {
      OR: [
        { blockerId: firstUserId, blockedId: secondUserId },
        { blockerId: secondUserId, blockedId: firstUserId },
      ],
    },
    select: { id: true },
  });
  return Boolean(block);
}

export async function getPrivateChatStatuses(userId: string, targetIds: string[]): Promise<Record<string, PrivateChatStatus>> {
  const ids = [...new Set(targetIds.filter((id) => id !== userId))];
  if (ids.length === 0) return {};

  const invitations = await prisma.directMessageInvitation.findMany({
    where: {
      status: { in: ["pending", "accepted"] },
      OR: [
        { senderId: userId, recipientId: { in: ids } },
        { recipientId: userId, senderId: { in: ids } },
      ],
    },
    select: { senderId: true, recipientId: true, status: true },
  });

  const statuses: Record<string, PrivateChatStatus> = {};
  for (const invitation of invitations) {
    const otherId = invitation.senderId === userId ? invitation.recipientId : invitation.senderId;
    if (invitation.status === "accepted") statuses[otherId] = "accepted";
    else if (invitation.status === "pending" && !statuses[otherId]) statuses[otherId] = "pending";
  }
  return statuses;
}
