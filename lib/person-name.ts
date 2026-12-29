import "server-only";
import prisma from "@/lib/prisma";

// Every person has one name in the app: the one under Edit profile. Teachers had a second one in the past.
// When the real name is empty, the old teaching name is copied once. A name that is already there is never changed.
export async function fillEmptyName(userId: string, name: string, oldTeachingName: string | null | undefined): Promise<string> {
  const old = oldTeachingName?.trim();
  if (name.trim() || !old) return name;
  await prisma.user.updateMany({ where: { id: userId, name }, data: { name: old } });
  return old;
}
