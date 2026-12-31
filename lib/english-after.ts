import "server-only";
import prisma from "@/lib/prisma";

/** The switch "English after Chinese" of one person (Settings, Voice). It is on until the person switches it off. */
export async function englishAfterOf(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { englishAfterChinese: true } });
  return user?.englishAfterChinese ?? true;
}
