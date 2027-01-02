"use server";

// Server actions for following, private chat invitations, messages, blocking and reporting people.
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { textProblem } from "@/lib/link-permission";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { Prisma } from "@/generated/prisma/client";
import { communityProblem } from "@/lib/community-gate";
import { lockedIds } from "@/lib/age-lock";
import { BLOCK_ERROR, getBlockers, hasBlockBetweenUsers, INVITES_PER_DAY, inviteWaitUntil } from "@/lib/community-access";
import { rateLimitAllows, rateLimitHit } from "@/lib/db-rate-limit";
import { acceptRequests, askToFollow, cancelRequest, declineRequest, type FollowState, removeFollowsBetween } from "@/lib/follow";
import { tellAboutFollow } from "@/lib/follow-email";
import { isMissingTable, NOT_READY } from "@/lib/new-tables";
import { invitationKey } from "@/lib/notification-kinds";
import { notify, removeNotice } from "@/lib/notify";
import { chatProblem, tellAboutMessage } from "@/lib/private-chat";
import { visibilityOf } from "@/lib/profile-visibility";
import { deleteOwnAudio } from "@/lib/storage";
import { FOLLOW_BLOCKED_NOTICE, NO_FOLLOWERS } from "@/lib/ui-text";

const idSchema = z.string().min(1).max(60);
type Result = { ok: true } | { ok: false; error: string };

// Follows a person (follow = true), or stops following and takes a waiting request back (follow = false).
// A public profile is followed at once. A private profile gets a request, and its owner must accept it.
export async function setFollowAction(targetId: string, follow: boolean): Promise<{ ok: true; state: FollowState } | { ok: false; error: string }> {
  const userId = await requireUserId();
  const parsed = z.object({ targetId: idSchema, follow: z.boolean() }).safeParse({ targetId, follow });
  if (!parsed.success || parsed.data.targetId === userId) return { ok: false, error: "Invalid input" };
  const target = await prisma.user.findUnique({ where: { id: parsed.data.targetId }, select: { id: true } });
  if (!target || (follow && (await lockedIds()).includes(target.id))) return { ok: false, error: "This person could not be found." };

  let state: FollowState = "none";
  try {
    if (!parsed.data.follow) {
      await cancelRequest(userId, target.id);
      await prisma.follow.deleteMany({ where: { followerId: userId, followingId: target.id } });
    } else {
      const gate = await communityProblem(userId);
      if (gate) return { ok: false, error: gate };
      // Permission check: a block in either direction stops following. The blocked person gets clear words.
      if ((await getBlockers(userId)).has(target.id)) return { ok: false, error: FOLLOW_BLOCKED_NOTICE.en };
      if (await hasBlockBetweenUsers(userId, target.id)) return { ok: false, error: BLOCK_ERROR };
      const pair = { followerId: userId, followingId: target.id };
      const already = await prisma.follow.findUnique({ where: { followerId_followingId: pair }, select: { id: true } });
      const visibility = already ? null : await visibilityOf(target.id);
      if (already) state = "following";
      // Permission check: "Only me" takes no new followers.
      else if (visibility === "nobody") return { ok: false, error: NO_FOLLOWERS.en };
      else if (visibility !== "everyone") {
        // At most 30 requests a day, so nobody can flood other people.
        const dayKey = `follow-request:${userId}`;
        if (!(await rateLimitAllows(dayKey, 30))) return { ok: false, error: "You can send 30 follow requests a day. Please try again tomorrow." };
        const problem = await askToFollow(userId, target.id);
        if (problem) return { ok: false, error: problem };
        await rateLimitHit(dayKey, 24 * 60 * 60 * 1000);
        state = "waiting";
      } else {
        await prisma.follow.upsert({ where: { followerId_followingId: pair }, create: pair, update: {}, select: { id: true } });
        state = "following";
        // The follow is saved. An email goes out after the answer, when the rules in lib/follow-email.ts allow it.
        tellAboutFollow(userId, target.id);
      }
    }
  } catch (error) {
    // Before the database push a private profile cannot be asked. It stays closed.
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[social] could not change follow:", error);
    return { ok: false, error: "This could not be saved. Please try again." };
  }
  revalidatePath("/", "layout");
  return { ok: true, state };
}

// The owner's answer to a follow request. Only the owner's own requests are searched.
export async function answerFollowRequestAction(input: unknown): Promise<Result> {
  const userId = await requireUserId();
  const parsed = z.object({ requesterId: idSchema, accept: z.boolean() }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "This request could not be found." };
  const { requesterId, accept } = parsed.data;
  try {
    const done = accept ? (await acceptRequests(userId, requesterId)) > 0 : await declineRequest(userId, requesterId);
    if (!done) return { ok: false, error: "This request is no longer waiting." };
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[social] could not answer follow request:", error);
    return { ok: false, error: "This could not be saved. Please try again." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

// Sends a private chat invitation. The rules: follow first, no block, invitations on,
// five a day, and 14 days of waiting after a decline.
export async function inviteToPrivateChatAction(input: unknown): Promise<Result> {
  const userId = await requireUserId();
  const parsed = z.object({
    recipientId: idSchema,
    message: z.string().trim().min(1).max(500),
  }).safeParse(input);

  if (!parsed.success || parsed.data.recipientId === userId) {
    return { ok: false, error: "Choose a valid learner to invite." };
  }
  // The person must be 18 or older and have a confirmed email before writing to others. See lib/community-gate.ts.
  const gate = await communityProblem(userId);
  if (gate) return { ok: false, error: gate };

  // Links are only for teachers and the admin. Email addresses and phone numbers only for the admin.
  const written = await textProblem(userId, [parsed.data.message]);
  if (written) return { ok: false, error: written };

  const recipient = await prisma.user.findUnique({
    where: { id: parsed.data.recipientId },
    select: { id: true, chatInvitesEnabled: true },
  });
  if (!recipient || (await lockedIds()).includes(recipient.id)) return { ok: false, error: "This learner could not be found." };
  if (await hasBlockBetweenUsers(userId, recipient.id)) {
    return { ok: false, error: BLOCK_ERROR };
  }
  // Permission check: when the switch is off, nobody can invite this person, not even followers.
  if (!recipient.chatInvitesEnabled) return { ok: false, error: "This learner is not accepting invitations right now." };
  // Permission check: only followers can invite. With a private profile, that means the owner accepted them.
  const follows = await prisma.follow.findUnique({
    where: { followerId_followingId: { followerId: userId, followingId: recipient.id } },
    select: { id: true },
  });
  if (!follows) return { ok: false, error: "Follow this learner before sending a private-chat invitation." };

  // At most five new invitations a day. The count is kept apart from the invitations,
  // so cancelling one does not give an extra try.
  const dayKey = `invite:${userId}`;
  if (!(await rateLimitAllows(dayKey, INVITES_PER_DAY))) {
    return { ok: false, error: "You can send 5 new invitations a day. Please try again tomorrow." };
  }

  // Everything below runs as one step in the database. If two invitations arrive at the
  // same moment, only one is saved.
  try {
    const problem = await prisma.$transaction(async (tx) => {
      const invitations = await tx.directMessageInvitation.findMany({
        where: { OR: [{ senderId: userId, recipientId: recipient.id }, { senderId: recipient.id, recipientId: userId }] },
        select: { id: true, senderId: true, status: true, updatedAt: true },
      });
      if (invitations.some((item) => item.status === "accepted")) return "You already have an accepted private chat with this person.";
      if (invitations.some((item) => item.status === "pending")) return "An invitation is already waiting.";

      const declined = invitations.find((item) => item.status === "declined" && item.senderId === userId);
      const until = inviteWaitUntil(declined?.updatedAt);
      if (until) return `You can invite this person again after ${until.toLocaleDateString("en", { day: "numeric", month: "long" })}.`;

      if (declined) {
        await tx.directMessageInvitation.update({
          where: { id: declined.id },
          data: { message: parsed.data.message, status: "pending", createdAt: new Date() },
        });
      } else {
        await tx.directMessageInvitation.create({
          data: { senderId: userId, recipientId: recipient.id, message: parsed.data.message },
        });
      }
      return null;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    if (problem) return { ok: false, error: problem };
  } catch (error) {
    // P2002: the same invitation already exists. P2034: another invitation was saved at the same moment.
    if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2034"].includes(error.code)) {
      return { ok: false, error: "An invitation is already waiting." };
    }
    console.error("[social] could not save invitation:", error);
    return { ok: false, error: "The invitation could not be sent. Please try again." };
  }
  await rateLimitHit(dayKey, 24 * 60 * 60 * 1000);

  // The bell and the phone alert only say who it is from. The words of the invitation stay in the Inbox.
  after(async () => {
    const sender = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
    if (sender) await notify({ userId: recipient.id, type: "chat_invitation", kind: "chat_invitation", key: invitationKey(userId), message: `${sender.name} invites you to a private chat.`, link: "/community/inbox#invitations" });
  });
  revalidatePath("/community/inbox");
  return { ok: true };
}

// Takes back an invitation that has not been answered. Only the sender can do this.
export async function cancelPrivateChatInviteAction(recipientId: string): Promise<Result> {
  const userId = await requireUserId();
  const parsed = idSchema.safeParse(recipientId);
  if (!parsed.success) return { ok: false, error: "This invitation could not be found." };
  const removed = await prisma.directMessageInvitation.deleteMany({
    where: { senderId: userId, recipientId: parsed.data, status: "pending" },
  });
  if (!removed.count) return { ok: false, error: "This invitation was already answered." };
  await removeNotice(parsed.data, invitationKey(userId));
  revalidatePath("/community/inbox");
  return { ok: true };
}

// Accepts or declines an invitation. Only the person who received it can do this.
export async function respondToPrivateChatInviteAction(input: unknown): Promise<Result> {
  const userId = await requireUserId();
  const parsed = z.object({ invitationId: idSchema, accept: z.boolean() }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "This invitation could not be updated." };
  // Accepting opens a chat and sends a first message, so it needs the same check. Declining always works.
  const gate = parsed.data.accept ? await communityProblem(userId) : null;
  if (gate) return { ok: false, error: gate };

  const invitation = await prisma.directMessageInvitation.findFirst({
    where: { id: parsed.data.invitationId, recipientId: userId, status: "pending" },
    select: { id: true, senderId: true, sender: { select: { name: true } } },
  });
  if (!invitation) return { ok: false, error: "This invitation is no longer pending." };
  if (parsed.data.accept && await hasBlockBetweenUsers(invitation.senderId, userId)) {
    return { ok: false, error: BLOCK_ERROR };
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      // The status check stops a double tap from accepting twice.
      const result = await tx.directMessageInvitation.updateMany({
        where: { id: invitation.id, status: "pending" },
        data: { status: parsed.data.accept ? "accepted" : "declined" },
      });
      if (result.count && parsed.data.accept) {
        await tx.directMessage.create({
          data: { senderId: userId, recipientId: invitation.senderId, text: `Hi ${invitation.sender.name}! I accepted your private chat invitation.` },
        });
      }
      return result.count;
    });
    if (!updated) return { ok: false, error: "This invitation is no longer pending." };
  } catch (error) {
    console.error("[social] could not answer invitation:", error);
    return { ok: false, error: "This invitation could not be updated. Please try again." };
  }
  // It is answered, so the line in the bell is not needed any more.
  await removeNotice(userId, invitationKey(invitation.senderId));

  revalidatePath("/community/inbox");
  revalidatePath("/community/messages");
  return { ok: true };
}

// Turns private chat invitations on or off for the signed in person.
export async function togglePrivateChatSettingsAction(enabled: boolean): Promise<Result> {
  const userId = await requireUserId();
  await prisma.user.update({ where: { id: userId }, data: { chatInvitesEnabled: enabled }, select: { id: true } });
  revalidatePath("/", "layout");
  return { ok: true };
}

// Blocks a person. Follows in both directions, follow requests and waiting invitations between the two are removed.
export async function blockUserAction(targetId: string): Promise<Result> {
  const userId = await requireUserId();
  const parsed = idSchema.safeParse(targetId);
  if (!parsed.success || parsed.data === userId) return { ok: false, error: "Invalid user." };

  await prisma.userBlock.upsert({
    where: { blockerId_blockedId: { blockerId: userId, blockedId: parsed.data } },
    update: {},
    create: { blockerId: userId, blockedId: parsed.data },
  });
  await prisma.directMessageInvitation.deleteMany({
    where: {
      status: "pending",
      OR: [{ senderId: userId, recipientId: parsed.data }, { senderId: parsed.data, recipientId: userId }],
    },
  });
  await Promise.all([removeNotice(userId, invitationKey(parsed.data)), removeNotice(parsed.data, invitationKey(userId))]);
  await removeFollowsBetween(userId, parsed.data);
  // Buttons on posts, profiles and lists change at once.
  revalidatePath("/", "layout");
  return { ok: true };
}

// Removes a block. Only the person who made the block can remove it.
export async function unblockUserAction(targetId: string): Promise<Result> {
  const userId = await requireUserId();
  const parsed = idSchema.safeParse(targetId);
  if (!parsed.success) return { ok: false, error: "Invalid user." };
  await prisma.userBlock.deleteMany({ where: { blockerId: userId, blockedId: parsed.data } });
  revalidatePath("/", "layout");
  return { ok: true };
}

// Reports a person to the admin.
export async function reportPrivateThreadAction(input: unknown): Promise<Result> {
  const userId = await requireUserId();
  const parsed = z.object({
    targetUserId: idSchema,
    note: z.string().trim().min(1).max(500),
  }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Write a short note about the problem." };
  // The person must be 18 or older and have a confirmed email before writing to others. See lib/community-gate.ts.
  const gate = await communityProblem(userId);
  if (gate) return { ok: false, error: gate };
  // At most ten reports a day, so nobody can flood the admin.
  if (!(await rateLimitAllows(`user-report:${userId}`, 10))) return { ok: false, error: "You’ve reached today’s limit of 10 reports." };
  await rateLimitHit(`user-report:${userId}`, 24 * 60 * 60 * 1000);

  await prisma.userReport.create({
    data: {
      reporterId: userId,
      reportedUserId: parsed.data.targetUserId,
      note: parsed.data.note,
      status: "open",
    },
  });

  revalidatePath("/community/messages");
  return { ok: true };
}

const messageSchema = z.object({
  recipientId: idSchema,
  text: z
    .string()
    .trim()
    .min(1, "Type a message")
    .max(1000)
    .refine((s) => !/[\u3400-\u9fff]/.test(s), "Please type pinyin, not Chinese characters"),
});

// Sends a private message. Only possible after an invitation was accepted.
export async function sendMessageAction(input: unknown): Promise<Result> {
  const userId = await requireUserId();
  const parsed = messageSchema.safeParse(input);
  if (!parsed.success || parsed.data.recipientId === userId) {
    return { ok: false, error: parsed.success ? "Invalid input" : (parsed.error.issues[0]?.message ?? "Invalid input") };
  }

  const closed = await chatProblem(userId, parsed.data.recipientId);
  if (closed) return { ok: false, error: closed };

  // Links are only for teachers and the admin. Email addresses and phone numbers only for the admin.
  const problem = await textProblem(userId, [parsed.data.text]);
  if (problem) return { ok: false, error: problem };

  const { recipientId, text } = parsed.data;
  const message = await prisma.directMessage.create({ data: { senderId: userId, recipientId, text }, select: { sender: { select: { name: true } } } });
  tellAboutMessage(userId, message.sender.name, recipientId);
  revalidatePath(`/community/messages/${parsed.data.recipientId}`);
  revalidatePath("/community/messages");
  return { ok: true };
}

// Deletes one message for both people. Only the person who sent it can do this. A recording is deleted with it.
// The words are gone for good. An empty line stays, and both people see "Message deleted" in its place.
export async function deleteMessageAction(messageId: string): Promise<Result> {
  const userId = await requireUserId();
  const parsed = idSchema.safeParse(messageId);
  // Permission check: only the person's own messages are searched.
  const message = parsed.success ? await prisma.directMessage.findFirst({ where: { id: parsed.data, senderId: userId }, select: { id: true, recipientId: true, voiceNoteUrl: true } }) : null;
  if (!message) return { ok: false, error: "This message could not be found." };
  try {
    // The recording goes first. When that fails, the message stays and the person can try again.
    await deleteOwnAudio(message.voiceNoteUrl);
    await prisma.directMessage.updateMany({ where: { id: message.id }, data: { text: "", voiceNoteUrl: null } });
    // A message that was never read is not "New" any more.
    await prisma.directMessage.updateMany({ where: { id: message.id, readAt: null }, data: { readAt: new Date() } });
  } catch (error) {
    console.error("[social] could not delete message:", error);
    return { ok: false, error: "This message could not be deleted. Please try again." };
  }
  revalidatePath(`/community/messages/${message.recipientId}`);
  revalidatePath("/community/messages");
  return { ok: true };
}
