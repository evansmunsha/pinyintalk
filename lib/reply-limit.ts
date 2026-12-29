import "server-only";
import { isMistakeReportAdmin } from "@/lib/admin";
import { LIMITS } from "@/lib/config";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";

// At most 30 replies a day for each person: replies to posts and comments on videos together, counted in the database.
// The admin has no limit. It gives the words to show, or null when the person may write.
export async function repliesProblem(userId: string): Promise<string | null> {
  const dayStart = new Date();
  dayStart.setUTCHours(0, 0, 0, 0);
  const [replies, comments] = await Promise.all([
    prisma.teacherResponse.count({ where: { teacherId: userId, createdAt: { gte: dayStart } } }),
    ifReady(() => prisma.teachingVideoComment.count({ where: { authorId: userId, createdAt: { gte: dayStart } } }), 0),
  ]);
  if (replies + comments < LIMITS.repliesPerDay || (await isMistakeReportAdmin(userId))) return null;
  return `You wrote ${LIMITS.repliesPerDay} replies today. Thank you for helping! Please come back tomorrow.`;
}
