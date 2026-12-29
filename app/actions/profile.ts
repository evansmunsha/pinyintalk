"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { LINK_ERROR, linksBlocked } from "@/lib/link-permission";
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
export async function saveProfileAction(input: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  const userId = await requireUserId();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const { name, pinyinName, bio, languages } = parsed.data;
  // Only teachers and the admin may share links.
  if (await linksBlocked(userId, [name, pinyinName, bio, ...languages])) return { ok: false, error: LINK_ERROR };
  try {
    await prisma.user.update({ where: { id: userId }, data: { name, pinyinName: pinyinName || null, bio: bio || null, spokenLanguages: languages }, select: { id: true } });
  } catch (error) {
    console.error("[profile] could not save:", error);
    return { ok: false, error: "Your profile could not be saved. Please try again." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
