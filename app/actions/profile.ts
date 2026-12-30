"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { lockAccount, type LockReason } from "@/lib/age-lock";
import { saysUnder18 } from "@/lib/age-text";
import { KIND_WORDS_TAG } from "@/lib/kind-words";
import { textProblem } from "@/lib/link-permission";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

const noHanzi = (text: string) => !/[㐀-鿿]/.test(text);
const plain = (max: number) => z.string().trim().max(max).refine(noHanzi, "Please use pinyin or English, not Chinese characters.");
const schema = z.object({
  name: plain(80).refine((value) => value.length >= 2, "Your name needs at least 2 letters."),
  pinyinName: plain(60),
  bio: plain(600),
  languages: z.array(plain(40).refine((value) => value.length > 0)).max(8, "You can add up to 8 languages."),
});

// Saves the words shown on the person's own public profile.
export async function saveProfileAction(input: unknown): Promise<{ ok: true; /** The account is locked now. */ locked?: boolean } | { ok: false; error: string }> {
  const userId = await requireUserId();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const { name, pinyinName, bio, languages } = parsed.data;
  // Links are only for teachers and the admin. Email addresses and phone numbers only for the admin.
  const problem = await textProblem(userId, [name, pinyinName, bio, ...languages]);
  if (problem) return { ok: false, error: problem };
  let sign: LockReason | null = null;
  try {
    // Only new words are checked, so an old text is never used again after the admin opened the account.
    const old = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true, pinyinName: true, bio: true } });
    if ((name !== old.name && saysUnder18(name)) || (pinyinName && pinyinName !== old.pinyinName && saysUnder18(pinyinName))) sign = "text:name";
    else if (bio && bio !== old.bio && saysUnder18(bio)) sign = "text:bio";
    await prisma.user.update({ where: { id: userId }, data: { name, pinyinName: pinyinName || null, bio: bio || null, spokenLanguages: languages }, select: { id: true } });
  } catch (error) {
    console.error("[profile] could not save:", error);
    return { ok: false, error: "Your profile could not be saved. Please try again." };
  }
  // A clear sign that the person is under 18 locks the account at once. Teachers and the admin are never locked.
  try {
    if (sign && (await lockAccount(userId, sign))) {
      updateTag(KIND_WORDS_TAG);
      return { ok: true, locked: true };
    }
  } catch (error) {
    console.error("[profile] could not lock the account:", error instanceof Error ? error.name : "unknown");
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
