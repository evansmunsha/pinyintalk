"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isMistakeReportAdmin } from "@/lib/admin";
import { startOfToday } from "@/lib/app-day";
import { communityProblem } from "@/lib/community-gate";
import { LIMITS } from "@/lib/config";
import { textProblem } from "@/lib/link-permission";
import { ifReady } from "@/lib/new-tables";
import { groupMuteKind } from "@/lib/notification-kinds";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

type ActionResult = { ok: true; groupId?: string } | { ok: false; error: string };

// Why this person cannot make one more group now, or null. The day starts at midnight in Zambia. The admin has no limit.
async function groupLimitProblem(userId: string): Promise<string | null> {
  const [all, today] = await Promise.all([
    prisma.communityGroup.count({ where: { ownerId: userId } }),
    prisma.communityGroup.count({ where: { ownerId: userId, createdAt: { gte: startOfToday() } } }),
  ]);
  const tooMany = all >= LIMITS.maxGroupsPerPerson;
  if ((!tooMany && today < LIMITS.groupsPerDay) || (await isMistakeReportAdmin(userId))) return null;
  return tooMany ? `You have ${all} groups. You cannot make more.` : "You made many groups today. Try again tomorrow.";
}

// Makes a learning group. Only teachers can do this.
export async function createCommunityGroupAction(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = z.object({
    name: z.string().trim().min(2).max(80),
    description: z.string().trim().min(10).max(500),
  }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Add a group name and a description of at least 10 characters." };
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (user?.role !== "teacher") return { ok: false, error: "Only approved teachers can create groups." };
  // The person must be 18 or older and have a confirmed email before writing to others. See lib/community-gate.ts.
  const gate = await communityProblem(userId);
  if (gate) return { ok: false, error: gate };
  const limit = await groupLimitProblem(userId);
  if (limit) return { ok: false, error: limit };
  // Teachers may share links, but only the admin may write an email address or a phone number.
  const problem = await textProblem(userId, [parsed.data.name, parsed.data.description]);
  if (problem) return { ok: false, error: problem };

  const group = await prisma.communityGroup.create({
    data: {
      ...parsed.data,
      ownerId: userId,
      members: { create: { userId } },
    },
    select: { id: true },
  });
  revalidatePath("/community/groups");
  return { ok: true, groupId: group.id };
}

// Adds the signed in person to a group.
export async function joinCommunityGroupAction(groupId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = z.string().min(1).max(60).safeParse(groupId);
  if (!parsed.success) return { ok: false, error: "This group could not be found." };
  const group = await prisma.communityGroup.findUnique({ where: { id: parsed.data }, select: { id: true } });
  if (!group) return { ok: false, error: "This group could not be found." };
  await prisma.communityGroupMember.upsert({
    where: { groupId_userId: { groupId: group.id, userId } },
    create: { groupId: group.id, userId },
    update: {},
  });
  revalidatePath(`/community/groups/${group.id}`);
  revalidatePath("/community/groups");
  return { ok: true };
}

// Takes the signed in person out of a group. Only the membership goes: their posts and replies stay in the group.
export async function leaveCommunityGroupAction(groupId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = z.string().min(1).max(60).safeParse(groupId);
  if (!parsed.success) return { ok: false, error: "This group could not be found." };
  const group = await prisma.communityGroup.findUnique({ where: { id: parsed.data }, select: { id: true, ownerId: true } });
  if (!group) return { ok: false, error: "This group could not be found." };
  // A group needs the teacher who made it.
  if (group.ownerId === userId) return { ok: false, error: "You made this group, so you cannot leave it." };
  const { count } = await prisma.communityGroupMember.deleteMany({ where: { groupId: group.id, userId } });
  if (count === 0) return { ok: false, error: "You are not in this group." };
  // The switch for this group goes too. Somebody who joins again starts with notifications on.
  await ifReady(() => prisma.notificationMute.deleteMany({ where: { userId, kind: groupMuteKind(group.id) } }), null);
  revalidatePath(`/community/groups/${group.id}`);
  revalidatePath("/community/groups");
  return { ok: true };
}
