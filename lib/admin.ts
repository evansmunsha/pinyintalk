import "server-only";
import prisma from "@/lib/prisma";

// The id of the admin account, or null. Pages use it to know which posts the admin wrote.
export async function adminUserId(): Promise<string | null> {
  const adminEmail = process.env.ADMIN_EMAIL?.trim();
  if (!adminEmail) return null;
  const admin = await prisma.user.findFirst({ where: { email: { equals: adminEmail, mode: "insensitive" } }, select: { id: true } });
  return admin?.id ?? null;
}

// The admin check: compares the person's email with the ADMIN_EMAIL setting.
export async function isMistakeReportAdmin(userId: string): Promise<boolean> {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail) return false;

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
  return user?.email.trim().toLowerCase() === adminEmail;
}
