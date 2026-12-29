import "server-only";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { mayShowCard } from "@/lib/seen-cards";

// The welcome card for a new teacher. It shows until the teacher taps the X or saves a Teaching profile once.
export async function findTeacherWelcome(userId: string): Promise<{ canPublish: boolean } | null> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (user?.role !== "teacher" || !(await mayShowCard(userId, "teacher-welcome"))) return null;
  const profile = await ifReady(() => prisma.teacherProfile.findUnique({ where: { userId }, select: { publishedAt: true, updatedAt: true } }), null);
  if (!profile?.publishedAt) return { canPublish: true };
  // The admin's "yes" publishes the answers of the application. A change after that was made by the teacher.
  const savedLater = profile.updatedAt.getTime() - profile.publishedAt.getTime() > 60_000;
  if (savedLater) return null;
  // Published without an application: then the teacher saved it without help, and knows the page already.
  const approved = await prisma.teacherApplication.findFirst({ where: { userId, status: "approved" }, select: { id: true } });
  return approved ? { canPublish: false } : null;
}
