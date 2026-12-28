import { MeShell } from "@/components/MeShell";
import { isMistakeReportAdmin } from "@/lib/admin";
import { unreadCount } from "@/lib/notify";
import { levelLockedUntil } from "@/lib/level-lock";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import "./me.css";

// Your own page: account, settings, level and links.
export default async function MePage() {
  const userId = await requireUserId();
  const [user, isAdmin, unread] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        email: true,
        profileImageUrl: true,
        englishAfterChinese: true,
        role: true,
        nativeSpeaker: true,
        chatInvitesEnabled: true,
        proficiencyLevelSetAt: true,
      },
    }),
    isMistakeReportAdmin(userId),
    unreadCount(userId),
  ]);

  return (
    <MeShell
      userId={userId}
      name={user?.name ?? ""}
      email={user?.email ?? ""}
      imageUrl={user?.profileImageUrl ?? null}
      englishAfter={user?.englishAfterChinese ?? true}
      chatInvites={user?.chatInvitesEnabled ?? true}
      role={user?.role ?? "beginner"}
      nativeSpeaker={user?.nativeSpeaker ?? false}
      isAdmin={isAdmin}
      unread={unread}
      levelLockedUntil={levelLockedUntil(user?.proficiencyLevelSetAt ?? null)?.toLocaleDateString("en", { day: "numeric", month: "long" }) ?? null}
    />
  );
}
