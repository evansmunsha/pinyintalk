"use server";

import { after } from "next/server";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { isMistakeReportAdmin } from "@/lib/admin";
import { logAdmin } from "@/lib/admin-log";
import { isMissingTable, NOT_READY } from "@/lib/new-tables";
import { requireUserId } from "@/lib/session";
import { TEACHING_VIDEO_SECONDS } from "@/lib/teaching-video-rules";
import { CAPTIONS_MAX, captionsProblem, WELCOME_PLACE_KEYS, WELCOME_TITLE_MAX } from "@/lib/welcome-video-rules";
import { addWelcomeVideo, checkWelcomeUpload, clearPlace, hideWelcomeVideo, placeIsTaken, removeUnsavedWelcomeFiles, removeWelcomeVideo, saveWelcomeThumb, showWelcomeVideo, WELCOME_TAG } from "@/lib/welcome-videos";

type Result = { ok: true } | { ok: false; error: string };
const id = z.string().min(1).max(60);
const title = z.string().trim().min(3, "Please write both titles.").max(WELCOME_TITLE_MAX).refine((text) => !/[\u3400-\u9fff]/.test(text), "Please use pinyin, not Chinese characters.");

// Runs a step of the admin, with the permission check, and turns a surprise into a friendly message.
async function asAdmin(step: (adminId: string) => Promise<string | void>): Promise<Result> {
  const adminId = await requireUserId();
  if (!(await isMistakeReportAdmin(adminId))) return { ok: false, error: "You are not allowed to do that." };
  try {
    const problem = await step(adminId);
    if (problem) return { ok: false, error: problem };
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[welcome videos]", error instanceof Error ? error.name : "unknown");
    return { ok: false, error: "This could not be saved. Please try again." };
  }
  updateTag(WELCOME_TAG);
  revalidatePath("/", "layout");
  return { ok: true };
}

const videoSchema = z.object({
  path: z.string().min(1, "Please add your video first.").max(200),
  seconds: z.number().int().min(1).max(TEACHING_VIDEO_SECONDS + 2),
  titlePy: title,
  titleEn: title,
  place: z.enum(WELCOME_PLACE_KEYS, "Please choose where the video goes."),
  /** The admin said yes to "This place already has a video. Replace it?" */
  replace: z.boolean(),
  thumb: z.string().max(200_000).nullable(),
  captions: z.string().max(CAPTIONS_MAX).nullable(),
});

// Saves a video that is already uploaded. It stays off until the admin switches it on.
export async function addWelcomeVideoAction(input: unknown): Promise<Result> {
  return asAdmin(async (adminId) => {
    const parsed = videoSchema.safeParse(input);
    if (!parsed.success) return parsed.error.issues[0]?.message ?? "Please check the form.";
    const { thumb, captions, replace, ...video } = parsed.data;
    if (!replace && (await placeIsTaken(video.place))) return "This place already has a video. Please choose the place again.";
    const badCaptions = captions && captionsProblem(captions);
    if (badCaptions) return badCaptions;
    const bytes = await checkWelcomeUpload(adminId, video.path);
    if (bytes === null) return "The video could not be found. Please send it again.";
    if (replace) await clearPlace(video.place);
    await addWelcomeVideo({ ...video, bytes, captions, thumbPath: thumb ? await saveWelcomeThumb(adminId, thumb) : null });
    await logAdmin("Welcome video added", video.titleEn);
    after(() => removeUnsavedWelcomeFiles(adminId));
  });
}

export async function showWelcomeVideoAction(videoId: string, shown: boolean): Promise<Result> {
  return asAdmin(async () => { if (!(await showWelcomeVideo(id.parse(videoId), shown === true))) return "This video is no longer here."; });
}

export async function deleteWelcomeVideoAction(videoId: string): Promise<Result> {
  return asAdmin(async () => {
    const name = await removeWelcomeVideo(id.parse(videoId));
    if (!name) return "This video is no longer here.";
    await logAdmin("Welcome video deleted", name);
  });
}

// "Hide" on a card, or the end of the Start here video. The card never comes back for this person.
export async function hideWelcomeVideoAction(videoId: string): Promise<Result> {
  const userId = await requireUserId();
  const parsed = id.safeParse(videoId);
  if (!parsed.success) return { ok: false, error: "This video is no longer here." };
  try {
    // Before the database push nothing is saved, and the card comes back the next time.
    await hideWelcomeVideo(userId, parsed.data);
    return { ok: true };
  } catch (error) {
    console.error("[welcome videos] could not hide:", error instanceof Error ? error.name : "unknown");
    return { ok: false, error: "This could not be saved. Please try again." };
  }
}
