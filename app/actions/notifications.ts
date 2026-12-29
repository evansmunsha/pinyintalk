"use server";

import { isMissingTable, NOT_READY } from "@/lib/new-tables";
import { groupMuteKind, NOTICE_KINDS } from "@/lib/notification-kinds";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

// Switches one kind of notification, or the notifications of one group, on or off.
// A saved row means "off". No row means "on", so everything is on for new people.
export async function setNoticeAction(kind: string, on: boolean): Promise<{ ok: true } | { ok: false; error: string }> {
  const userId = await requireUserId();
  if (typeof kind !== "string" || typeof on !== "boolean" || kind.length > 80) return { ok: false, error: "This did not work. Please try again." };
  try {
    if (!Object.hasOwn(NOTICE_KINDS, kind)) {
      // Not one of our kinds, so it must be a group this person is in.
      const groupId = kind.slice(groupMuteKind("").length);
      const member = kind === groupMuteKind(groupId) && (await prisma.communityGroupMember.findUnique({ where: { groupId_userId: { groupId, userId } }, select: { id: true } }));
      if (!member) return { ok: false, error: "Join this group first." };
    }
    if (on) await prisma.notificationMute.deleteMany({ where: { userId, kind } });
    else await prisma.notificationMute.createMany({ data: [{ userId, kind }], skipDuplicates: true });
    return { ok: true };
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[notifications] could not save a switch:", error);
    return { ok: false, error: "This did not work. Please try again." };
  }
}
