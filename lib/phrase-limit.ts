import "server-only";
import { isMistakeReportAdmin } from "@/lib/admin";
import { LIMITS } from "@/lib/config";
import prisma from "@/lib/prisma";

const number = (value: number) => value.toLocaleString("en");

// Why this person cannot save this many new phrases, or null. Every place that adds phrases asks here first.
// The admin has no limit. Nothing is ever deleted: somebody with more phrases keeps them all.
export async function phraseProblem(userId: string, adding = 1): Promise<string | null> {
  const most = LIMITS.maxPhrasesPerPerson;
  const have = await prisma.phrase.count({ where: { userId } });
  if (have + adding <= most || (await isMistakeReportAdmin(userId))) return null;
  if (have >= most) return `You have ${number(have)} phrases. Delete some to add new ones.`;
  return `You have room for ${number(most - have)} more phrases, and this lesson has ${number(adding)} new ones. Delete some to add them.`;
}
