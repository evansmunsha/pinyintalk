import { MeShell } from "@/components/MeShell";
import { waitingRequestCount } from "@/lib/follow";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

// Your own page: picture, name, badges, and the way to your profile and to Settings.
export default async function MePage() {
  const userId = await requireUserId();
  const [user, waiting] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true, profileImageUrl: true, role: true, nativeSpeaker: true } }),
    waitingRequestCount(userId),
  ]);
  return <MeShell userId={userId} name={user.name} imageUrl={user.profileImageUrl} role={user.role} nativeSpeaker={user.nativeSpeaker} waitingRequests={waiting} />;
}
