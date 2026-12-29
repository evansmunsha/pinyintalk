import "server-only";
import { unstable_cache } from "next/cache";
import { adminUserId } from "@/lib/admin";
import prisma from "@/lib/prisma";
import type { Label } from "@/lib/ui-text";
import type { Prisma } from "@/generated/prisma/client";

// The numbers of people in the Admin room, and the same groups as filters of the People list.
// Suspended people and the admin are never counted. A deleted account is gone from the database, so it is not counted either.
// A native speaker has the Native speaker badge and not a level, like everywhere in the app. So the five badges together are "All people".

export const PEOPLE_GROUPS = {
  all: { py: "Suǒyǒu rén", en: "All people" },
  beginner: { py: "Chūxué zhě", en: "Beginners" },
  learner: { py: "Xuéxí zhě", en: "Learners" },
  advanced: { py: "Gāojí", en: "Advanced" },
  teacher: { py: "Lǎoshī", en: "Teachers" },
  native: { py: "Mǔyǔ zhě", en: "Native speakers" },
  today: { py: "Jīntiān jiārù", en: "Joined today" },
  week: { py: "Zuìjìn qī tiān", en: "Joined in the last 7 days" },
  month: { py: "Zuìjìn sānshí tiān", en: "Joined in the last 30 days" },
  private: { py: "Sīrén zīliào", en: "Private profile" },
  confirmed: { py: "Yóuxiāng yǐ quèrèn", en: "Confirmed email" },
} as const satisfies Record<string, Label>;
export type PeopleGroup = keyof typeof PEOPLE_GROUPS;
export const isPeopleGroup = (value: unknown): value is PeopleGroup => typeof value === "string" && Object.hasOwn(PEOPLE_GROUPS, value);

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);
// The day starts at midnight in world time (UTC), like all other numbers of a day in the app.
const startOfToday = () => new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`);

// The people in one group, for the People list.
export function peopleInGroup(group: PeopleGroup, adminId: string | null): Prisma.UserWhereInput {
  const only: Record<PeopleGroup, Prisma.UserWhereInput> = {
    all: {},
    beginner: { role: "beginner", nativeSpeaker: false },
    learner: { role: "learner", nativeSpeaker: false },
    advanced: { role: "advanced", nativeSpeaker: false },
    teacher: { role: "teacher" },
    native: { role: { not: "teacher" }, nativeSpeaker: true },
    today: { createdAt: { gte: startOfToday() } },
    week: { createdAt: { gte: daysAgo(7) } },
    month: { createdAt: { gte: daysAgo(30) } },
    private: { role: { not: "teacher" }, privateProfile: true },
    confirmed: { emailVerification: { isNot: null } },
  };
  return { AND: [only[group], { OR: [{ accountState: null }, { accountState: { suspendedAt: null } }] }, ...(adminId ? [{ id: { not: adminId } }] : [])] };
}

// One question to the database counts everything. The answer is remembered for one minute.
const countPeople = unstable_cache(
  async (adminId: string): Promise<Record<PeopleGroup, number>> => {
    const [row] = await prisma.$queryRaw<Array<Record<PeopleGroup, number>>>`
      SELECT
        COUNT(*)::int AS "all",
        (COUNT(*) FILTER (WHERE u."role"::text = 'beginner' AND NOT u."nativeSpeaker"))::int AS "beginner",
        (COUNT(*) FILTER (WHERE u."role"::text = 'learner' AND NOT u."nativeSpeaker"))::int AS "learner",
        (COUNT(*) FILTER (WHERE u."role"::text = 'advanced' AND NOT u."nativeSpeaker"))::int AS "advanced",
        (COUNT(*) FILTER (WHERE u."role"::text = 'teacher'))::int AS "teacher",
        (COUNT(*) FILTER (WHERE u."role"::text <> 'teacher' AND u."nativeSpeaker"))::int AS "native",
        (COUNT(*) FILTER (WHERE u."createdAt" >= ${startOfToday().toISOString()}::timestamp))::int AS "today",
        (COUNT(*) FILTER (WHERE u."createdAt" >= ${daysAgo(7).toISOString()}::timestamp))::int AS "week",
        (COUNT(*) FILTER (WHERE u."createdAt" >= ${daysAgo(30).toISOString()}::timestamp))::int AS "month",
        (COUNT(*) FILTER (WHERE u."role"::text <> 'teacher' AND u."privateProfile"))::int AS "private",
        COUNT(e."userId")::int AS "confirmed"
      FROM "User" u
      LEFT JOIN "AccountState" s ON s."userId" = u."id"
      LEFT JOIN "EmailVerification" e ON e."userId" = u."id"
      WHERE s."suspendedAt" IS NULL AND u."id" <> ${adminId}`;
    return row;
  },
  ["people-counts"],
  { revalidate: 60 },
);

// Null when the database cannot answer. The Admin room then shows one line instead of the numbers.
export async function peopleCounts(): Promise<Record<PeopleGroup, number> | null> {
  try {
    return await countPeople((await adminUserId()) ?? "");
  } catch (error) {
    console.error("[people counts] could not count:", error instanceof Error ? error.name : "unknown");
    return null;
  }
}
