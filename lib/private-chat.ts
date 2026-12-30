import "server-only";
import { after } from "next/server";
import { lockedIds } from "@/lib/age-lock";
import { BLOCK_ERROR, hasBlockBetweenUsers } from "@/lib/community-access";
import { communityProblem } from "@/lib/community-gate";
import { messageKey } from "@/lib/notification-kinds";
import { notify } from "@/lib/notify";
import prisma from "@/lib/prisma";

// Why this person cannot write to the other one now, or null. Written messages and voice messages use the same rules.
export async function chatProblem(userId: string, recipientId: string): Promise<string | null> {
  const gate = await communityProblem(userId);
  if (gate) return gate;
  if (await hasBlockBetweenUsers(userId, recipientId)) return BLOCK_ERROR;
  if ((await lockedIds()).includes(recipientId)) return "This person is not here right now.";
  const accepted = await prisma.directMessageInvitation.findFirst({
    where: {
      status: "accepted",
      OR: [{ senderId: userId, recipientId }, { senderId: recipientId, recipientId: userId }],
    },
    select: { id: true },
  });
  return accepted ? null : "A private-chat invitation must be accepted before you can send messages.";
}

// One line in the bell for each person who writes. It never says what is in the message.
export function tellAboutMessage(senderId: string, senderName: string, recipientId: string) {
  after(() => notify({ userId: recipientId, type: "private_message", kind: "message", key: messageKey(senderId), message: `${senderName} sent you a message.`, link: `/community/messages/${senderId}` }));
}
