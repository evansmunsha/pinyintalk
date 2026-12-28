"use server";

// Server actions for My Story: make a story, keep it, or remove it.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { LIMITS } from "@/lib/config";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { isMissingTable, NOT_READY } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { makeStory } from "@/lib/story";

type Result = { ok: true } | { ok: false; error: string };
const PAGE = "/learn/story";

// Makes one new story from the learner's saved phrases.
export async function makeStoryAction(): Promise<Result> {
  const userId = await requireUserId();
  const limitKey = `story:${userId}`;
  let counted = false;
  try {
    // Asked first, so no money is spent when the story could not be saved.
    await prisma.story.count({ where: { userId } });
    const phrases = await prisma.phrase.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 300, select: { pinyin: true, meaning: true, speechText: true } });
    if (phrases.length < LIMITS.storyMinPhrases) return { ok: false, error: `Save at least ${LIMITS.storyMinPhrases} phrases first.` };

    // Each story costs money, so there is a daily limit, counted in the database.
    const limit = await rateLimitTake(limitKey, LIMITS.storiesPerDay, 24 * 60 * 60 * 1000);
    if (!limit.allowed) return { ok: false, error: `You can make ${LIMITS.storiesPerDay} new stories a day. Please come back tomorrow.` };
    counted = true;

    // A different mix of phrases each time gives a different story.
    const mixed = phrases.map((phrase) => ({ phrase, order: Math.random() })).sort((a, b) => a.order - b.order).slice(0, LIMITS.storyMaxPhrases).map((item) => item.phrase);
    const lines = await makeStory(mixed);
    if (!lines) throw new Error("no correct story");
    await prisma.story.create({ data: { userId, lines }, select: { id: true } });
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    // A failed try is given back to the learner.
    if (counted) await prisma.authRateLimit.updateMany({ where: { key: limitKey, count: { gt: 0 } }, data: { count: { decrement: 1 } } }).catch(() => undefined);
    console.error("[story] could not make a story:", error instanceof Error ? error.message : "unknown");
    return { ok: false, error: "Mei could not make a story this time. Please try again in a moment." };
  }
  revalidatePath(PAGE);
  return { ok: true };
}

// Keeps a story in the "saved" list, or takes it out again.
export async function saveStoryAction(storyId: string, saved: boolean): Promise<Result> {
  const userId = await requireUserId();
  const parsed = z.object({ storyId: z.string().min(1).max(60), saved: z.boolean() }).safeParse({ storyId, saved });
  if (!parsed.success) return { ok: false, error: "This story could not be found." };
  // Stories are private: the owner is part of the search.
  const changed = await prisma.story.updateMany({ where: { id: parsed.data.storyId, userId }, data: { saved: parsed.data.saved } });
  if (!changed.count) return { ok: false, error: "This story could not be found." };
  revalidatePath(PAGE);
  return { ok: true };
}
