import { MeShell } from "@/components/MeShell";
import { isMistakeReportAdmin } from "@/lib/admin";
import { waitingAppeals } from "@/lib/age-lock";
import { waitingRequestCount } from "@/lib/follow";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

// Your own page: picture, name, badges, and the way to your profile and to Settings.
export default async function MePage() {
  const userId = await requireUserId();
  const [user, waiting, isAdmin] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true, profileImageUrl: true, role: true, nativeSpeaker: true } }),
    waitingRequestCount(userId),
    isMistakeReportAdmin(userId),
  ]);
  // The same number as on the Admin room row in Settings.
  const adminWaiting = isAdmin ? await waitingAppeals() : null;
  return <MeShell userId={userId} name={user.name} imageUrl={user.profileImageUrl} role={user.role} nativeSpeaker={user.nativeSpeaker} waitingRequests={waiting} adminWaiting={adminWaiting} />;
}
