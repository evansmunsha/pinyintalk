"use server";

import { isOffLink, setFollowEmail } from "@/lib/follow-email";
import { isMissingTable, NOT_READY } from "@/lib/new-tables";
import { FOLLOW_EMAIL_KIND, groupMuteKind, NOTICE_KINDS } from "@/lib/notification-kinds";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

// Switches one kind of notification, or the notifications of one group, on or off.
// A saved row means "off". No row means "on", so everything is on for new people.
export async function setNoticeAction(kind: string, on: boolean): Promise<{ ok: true } | { ok: false; error: string }> {
  const userId = await requireUserId();
  if (typeof kind !== "string" || typeof on !== "boolean" || kind.length > 80) return { ok: false, error: "This did not work. Please try again." };
  try {
    if (kind !== FOLLOW_EMAIL_KIND && !Object.hasOwn(NOTICE_KINDS, kind)) {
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

// The link "Turn these emails off" in an email about new followers. Nobody is signed in here: the signature in the link says whose
// switch it is, and it can change only this one switch.
export async function followEmailFromLinkAction(userId: string, signature: string, on: boolean): Promise<{ ok: true } | { ok: false; error: string }> {
  if (typeof userId !== "string" || typeof signature !== "string" || typeof on !== "boolean" || userId.length > 60 || signature.length > 100 || !isOffLink(userId, signature)) {
    return { ok: false, error: "This link is not complete. Open the link in the email again." };
  }
  try {
    await setFollowEmail(userId, on);
    return { ok: true };
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[notifications] could not switch off follow emails:", error instanceof Error ? error.name : "unknown");
    return { ok: false, error: "This did not work. Please try again." };
  }
}
