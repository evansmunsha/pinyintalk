import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { LIMITS } from "@/lib/config";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { findOrMakeClip, whereIsClip, withoutSilence } from "@/lib/speech-clips";
import { voiceAllowed, voiceUserId } from "@/lib/voiceAuth";

const bodySchema = z.object({
  text: z.string().trim().min(1).max(LIMITS.englishVoiceLetters),
  lang: z.enum(["zh", "en"]).default("zh"),
  // Kept for older clients. Slow playback is applied in the browser to the saved clip.
  slow: z.boolean().default(false),
  turnId: z.string().min(1).max(60).optional(),
}).refine(({ text, lang }) => lang === "en" || text.length <= 300);

// Mei's answer in a chat: gives the clip and also saves its place in that chat turn. All other sounds use /api/voice/clip.
export async function POST(request: Request) {
  if (!(await voiceAllowed())) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  // At most 40 clips a minute per person, counted in the database.
  const userId = await voiceUserId();
  const limit = await rateLimitTake(`voice-speak:${userId ?? "local"}`, 40, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many voice requests. Please try again in a moment." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid text." }, { status: 400 });

  const { text, lang, turnId } = parsed.data;
  if (turnId && !userId) return NextResponse.json({ error: "Please sign in to save this clip." }, { status: 401 });

  const turn = turnId && userId
    ? await prisma.conversationTurn.findFirst({ where: { id: turnId, userId }, select: { id: true, replyPinyin: true, replySpeech: true, replyEnglish: true } })
    : null;
  if (turnId && !turn) return NextResponse.json({ error: "Conversation turn not found." }, { status: 404 });
  if ((await whereIsClip(text, lang)).wrong) return NextResponse.json({ error: "This sound is being repaired." }, { status: 410 });

  const answer = await findOrMakeClip(text, lang, false, userId);
  if ("problem" in answer) return answer.problem;
  // The learner may have corrected their words while this sound was made. Then the turn has another answer, and this sound is not saved to it.
  if (turn && (lang === "zh" ? [turn.replySpeech, turn.replyPinyin] : [turn.replyEnglish]).some((words) => words?.trim() === text)) {
    await prisma.conversationTurn.update({
      where: { id: turn.id },
      data: lang === "zh" ? { replyZhAudioPath: answer.clip.path } : { replyEnAudioPath: answer.clip.path },
    });
  }
  return new Response(new Uint8Array(withoutSilence(answer.clip.wav)), {
    headers: { "Content-Type": "audio/wav", "Cache-Control": "private, max-age=86400", "X-Voice-Cache": answer.clip.made ? "generated" : "hit" },
  });
}
