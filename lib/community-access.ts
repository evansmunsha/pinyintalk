import prisma from "@/lib/prisma";
import { BLOCKED_NOTICE } from "@/lib/ui-text";

// What a person reads when a block stops something. The pages show the same words with pinyin.
export const BLOCK_ERROR = BLOCKED_NOTICE.en;

// Days a person must wait before inviting someone again after a decline.
export const INVITE_WAIT_DAYS = 14;
// New invitations one person may send in a day.
export const INVITES_PER_DAY = 5;

// The step two people are at with private chat. Used by the button on a profile.
export type ChatState =
  | { kind: "accepted" | "sent" | "received" | "follow" | "off" | "invite" }
  | { kind: "wait"; until: string };

// The one block check of the app. It does not matter who pressed Block.
// A block stops: messages, invitations, following, replies, voice feedback and corrections.
// It never hides posts, groups or profiles, and reports to the admin always work.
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

// Everyone this person has blocked, or who has blocked them.
export async function getBlockedIds(userId: string): Promise<string[]> {
  const blocks = await prisma.userBlock.findMany({
    where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
    select: { blockerId: true, blockedId: true },
  });
  return blocks.map((block) => (block.blockerId === userId ? block.blockedId : block.blockerId));
}

// Which of these people blocked this person. Used for the words "This person has blocked you".
export async function getBlockers(userId: string): Promise<Set<string>> {
  const blocks = await prisma.userBlock.findMany({ where: { blockedId: userId }, select: { blockerId: true } });
  return new Set(blocks.map((block) => block.blockerId));
}

// When a declined invitation may be sent again, or null if there is nothing to wait for.
export function inviteWaitUntil(declinedAt: Date | undefined): Date | null {
  if (!declinedAt) return null;
  const until = new Date(declinedAt.getTime() + INVITE_WAIT_DAYS * 24 * 60 * 60 * 1000);
  return until > new Date() ? until : null;
}

// Works out which chat step to show a visitor on someone's profile.
export async function getChatState(viewerId: string, target: { id: string; chatInvitesEnabled: boolean }, follows: boolean): Promise<ChatState> {
  const invitations = await prisma.directMessageInvitation.findMany({
    where: { OR: [{ senderId: viewerId, recipientId: target.id }, { senderId: target.id, recipientId: viewerId }] },
    select: { senderId: true, status: true, updatedAt: true },
  });
  if (invitations.some((item) => item.status === "accepted")) return { kind: "accepted" };
  const pending = invitations.find((item) => item.status === "pending");
  if (pending) return { kind: pending.senderId === viewerId ? "sent" : "received" };
  // Invitations switched off counts for everybody, also for followers, so it is said first.
  if (!target.chatInvitesEnabled) return { kind: "off" };
  if (!follows) return { kind: "follow" };
  const until = inviteWaitUntil(invitations.find((item) => item.status === "declined" && item.senderId === viewerId)?.updatedAt);
  if (until) return { kind: "wait", until: until.toLocaleDateString("en", { day: "numeric", month: "long" }) };
  return { kind: "invite" };
}

// Which of these people have an accepted private chat with the viewer.
export async function getAcceptedChatIds(userId: string, targetIds: string[]): Promise<Set<string>> {
  const invitations = targetIds.length === 0 ? [] : await prisma.directMessageInvitation.findMany({
    where: {
      status: "accepted",
      OR: [
        { senderId: userId, recipientId: { in: targetIds } },
        { recipientId: userId, senderId: { in: targetIds } },
      ],
    },
    select: { senderId: true, recipientId: true },
  });
  return new Set(invitations.map((item) => (item.senderId === userId ? item.recipientId : item.senderId)));
}
