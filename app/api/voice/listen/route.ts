import { NextResponse } from "next/server";
import { z } from "zod";
import { GEMINI_LISTEN_MODEL } from "@/lib/ai/config";
import { aiErrorResponse } from "@/lib/gemini";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { LIMITS } from "@/lib/config";
import prisma from "@/lib/prisma";
import { deleteOwnAudio, saveAudio } from "@/lib/storage";
import { askMei } from "@/lib/mei/reply";
import { stripHanzi } from "@/lib/pinyin";
import { bumpMeiUsage, meiRemaining } from "@/lib/usage";
import { talk, type Talked } from "@/lib/voice";
import { MISHEARD } from "@/lib/tone-analysis";
import { voiceAllowed, voiceUserId } from "@/lib/voiceAuth";

const MAX_BYTES = 2 * 1024 * 1024; // 15 seconds of 16kHz mono WAV is under 500KB

const historySchema = z
  .array(z.object({ role: z.enum(["user", "model"]), text: z.string().trim().min(1).max(400) }))
  .max(8);

// Listen AND reply in one Gemini call (faster than two). The page then plays the speech clips.
// With save=1 and a signed-in user, the turn and the learner's recording are saved to the conversation.
// When the words are not sure, there is no answer and nothing is saved: the page asks "Is this what you said?".
// After "Yes", or after the learner typed the right words, the page sends them in "said". Then Mei answers those words and does not
// listen again. With "turnId" they take the place of the wrong words in a message that was saved before.
export async function POST(request: Request) {
  if (!(await voiceAllowed())) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const started = Date.now();

  // Every signed in person is counted, whether or not the turn is saved, so the daily limit cannot be skipped.
  const speakerId = await voiceUserId();
  if (speakerId) {
    const limit = await rateLimitTake(`voice-listen:${speakerId}`, 15, 60_000);
    if (!limit.allowed) {
      return NextResponse.json({ error: "Too many recordings. Please try again in a moment." }, { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } });
    }
    if ((await meiRemaining(speakerId)) <= 0) {
      return NextResponse.json({ error: "You've used all of today's messages with Mei. Come back tomorrow!" }, { status: 429 });
    }
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("audio");
  let rawHistory: unknown = [];
  try {
    rawHistory = JSON.parse(String(form?.get("history") ?? "[]"));
  } catch {
    rawHistory = null;
  }
  const history = historySchema.safeParse(rawHistory);
  const said = z.string().max(LIMITS.saidLetters).transform((text) => stripHanzi(text)).safeParse(form?.get("said") ?? "");
  const saidEnglish = stripHanzi(String(form?.get("saidEnglish") ?? "")).slice(0, 300);
  const oldTurnId = said.data ? String(form?.get("turnId") ?? "") : "";
  const recording = file instanceof File && file.size > 0 && file.size <= MAX_BYTES && file.type === "audio/wav" ? file : null;
  if (!history.success || !said.success || (!recording && !oldTurnId)) {
    return NextResponse.json({ error: "Invalid recording." }, { status: 400 });
  }

  const userId = form?.get("save") === "1" ? speakerId : null;
  const conversationIdInput = String(form?.get("conversationId") ?? "");

  try {
    const audio = recording ? Buffer.from(await recording.arrayBuffer()) : null;
    const user = userId
      ? await prisma.user.findUnique({ where: { id: userId }, select: { name: true } })
      : null;
    if (userId && !user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
    const learnerName = user?.name.trim().split(/\s+/)[0] || "learner";
    const oldTurn = userId && oldTurnId
      ? await prisma.conversationTurn.findFirst({ where: { id: oldTurnId, userId }, select: { id: true, createdAt: true, conversationId: true, replyZhAudioPath: true, replyEnAudioPath: true } })
      : null;
    if (oldTurnId && !oldTurn) return NextResponse.json({ error: "This message is no longer here." }, { status: 404 });
    let result: Talked | null = null;
    if (said.data) {
      const phrases = userId ? await prisma.phrase.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: LIMITS.meiPhrasesInPrompt, select: { pinyin: true, meaning: true } }) : [];
      const reply = await askMei([...history.data, { role: "user", text: said.data }], phrases, learnerName, !saidEnglish);
      result = { heard: { pinyin: said.data, english: saidEnglish || reply.saidEnglish }, sure: true, reply: { pinyin: reply.pinyin, speech: reply.speech, english: reply.english }, toneFeedback: MISHEARD };
    } else if (audio) result = await talk(audio.toString("base64"), history.data, learnerName);
    console.log(`[timing] /api/voice/listen total: ${Date.now() - started}ms`);
    if (!result) {
      // Hearing nothing costs money too, so it counts like words that are not sure (below).
      if (speakerId && !(await rateLimitTake(`voice-unsure:${speakerId}`, LIMITS.meiDailyMessages, 86_400_000)).allowed) await bumpMeiUsage(speakerId);
      return NextResponse.json(
        { error: "I did not hear you. Speak a little louder and closer, then say it again." },
        { status: 422 }
      );
    }
    if (!result.reply) {
      // Asking again is not a message with Mei. But listening costs money too, so after many times in a day it does count.
      if (speakerId && !(await rateLimitTake(`voice-unsure:${speakerId}`, LIMITS.meiDailyMessages, 86_400_000)).allowed) await bumpMeiUsage(speakerId);
      return NextResponse.json({ ...result, ...(speakerId ? { remaining: await meiRemaining(speakerId) } : {}) });
    }
    if (!userId) {
      if (speakerId) await bumpMeiUsage(speakerId);
      return NextResponse.json(result);
    }

    // Save the turn. A failure here must not break the conversation itself.
    try {
      const words = {
        heardPinyin: result.heard.pinyin,
        heardEnglish: result.heard.english,
        replyPinyin: result.reply.pinyin,
        replyEnglish: result.reply.english,
        replySpeech: result.reply.speech ?? null,
      };
      if (oldTurn) {
        // The right words and the new answer take the place of the old ones. The recording of the learner stays.
        await prisma.conversationTurn.update({ where: { id: oldTurn.id }, data: { ...words, replyZhAudioPath: null, replyEnAudioPath: null } });
        await Promise.all([deleteOwnAudio(oldTurn.replyZhAudioPath), deleteOwnAudio(oldTurn.replyEnAudioPath)]).catch(() => undefined);
        const remaining = await bumpMeiUsage(userId);
        return NextResponse.json({ ...result, turnId: oldTurn.id, conversationId: oldTurn.conversationId, createdAt: oldTurn.createdAt, remaining });
      }
      if (conversationIdInput) {
        const owned = await prisma.conversation.findFirst({ where: { id: conversationIdInput, userId }, select: { id: true } });
        if (!owned) return NextResponse.json({ error: "Invalid conversation." }, { status: 400 });
      }
      // A new conversation is made in the same step as its first message, so History never gets an empty one.
      const turn = await prisma.conversationTurn.create({
        data: {
          conversation: conversationIdInput ? { connect: { id: conversationIdInput } } : { create: { userId } },
          user: { connect: { id: userId } },
          ...words,
        },
        select: { id: true, createdAt: true, conversationId: true },
      });
      const { conversationId } = turn;
      if (audio) {
        const learnerAudioPath = await saveAudio(`${userId}/${conversationId}/${turn.id}-learner.wav`, audio);
        await prisma.conversationTurn.update({ where: { id: turn.id }, data: { learnerAudioPath } });
      }
      await prisma.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });
      const remaining = await bumpMeiUsage(userId);
      return NextResponse.json({ ...result, turnId: turn.id, conversationId, createdAt: turn.createdAt, remaining });
    } catch (error) {
      console.error("[conversation] could not save turn:", error instanceof Error ? error.message : error);
      return NextResponse.json({ ...result, saveFailed: true });
    }
  } catch (error) {
    return aiErrorResponse("voice/listen", GEMINI_LISTEN_MODEL, error);
  }
}
