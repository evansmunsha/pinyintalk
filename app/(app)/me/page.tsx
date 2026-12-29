import { MeShell } from "@/components/MeShell";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

// Your own page: picture, name, badge, and the way to your profile and to Settings.
export default async function MePage() {
  const userId = await requireUserId();
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true, profileImageUrl: true, role: true, nativeSpeaker: true } });
  return <MeShell userId={userId} name={user.name} imageUrl={user.profileImageUrl} role={user.role} nativeSpeaker={user.nativeSpeaker} />;
}
