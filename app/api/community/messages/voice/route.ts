import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { rateLimitAllows, rateLimitHit } from "@/lib/db-rate-limit";
import { chatProblem, tellAboutMessage } from "@/lib/private-chat";
import prisma from "@/lib/prisma";
import { deleteAudio, saveAudio } from "@/lib/storage";
import { VOICE_MESSAGE_BYTES, VOICE_MESSAGE_SECONDS, VOICE_MESSAGES_PER_DAY, voiceMessagePath, wavSeconds } from "@/lib/voice-message";

const no = (error: string, status: number) => NextResponse.json({ error }, { status });

// Saves a voice message in a private chat. The recording goes into the private audio store.
// Only the two people of the chat can play it. See app/api/community/messages/[messageId]/audio.
export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return no("Please sign in.", 401);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return no("The recording could not be sent. Please try again.", 400);
  }
  const recipientId = form.get("recipientId");
  const audio = form.get("audio");
  if (typeof recipientId !== "string" || !recipientId || recipientId.length > 60 || recipientId === userId) return no("Invalid input", 400);
  if (!(audio instanceof File) || audio.size === 0) return no("The recording is empty. Please record it again.", 400);
  if (audio.size > VOICE_MESSAGE_BYTES) return no("Voice messages must be under 2 minutes.", 413);

  // Permission check: an accepted invitation, and no block in either direction.
  const problem = await chatProblem(userId, recipientId);
  if (problem) return no(problem, 403);

  const bytes = new Uint8Array(await audio.arrayBuffer());
  const length = wavSeconds(bytes);
  if (length === null) return no("The recording is not a valid WAV file. Please record it again.", 400);
  // Two extra seconds, because a phone does not stop at the exact moment.
  if (length > VOICE_MESSAGE_SECONDS + 2) return no("Voice messages must be under 2 minutes.", 413);

  const dayKey = `voice-message:${userId}`;
  if (!(await rateLimitAllows(dayKey, VOICE_MESSAGES_PER_DAY))) return no(`You can send ${VOICE_MESSAGES_PER_DAY} voice messages a day. Please try again tomorrow.`, 429);

  let path: string | null = null;
  try {
    path = await saveAudio(voiceMessagePath(randomUUID(), Math.max(1, Math.round(length))), Buffer.from(bytes));
    // A voice message has no words, so the text stays empty.
    const message = await prisma.directMessage.create({ data: { senderId: userId, recipientId, text: "", voiceNoteUrl: path }, select: { sender: { select: { name: true } } } });
    await rateLimitHit(dayKey, 24 * 60 * 60 * 1000);
    tellAboutMessage(userId, message.sender.name, recipientId);
  } catch (error) {
    if (path) await deleteAudio(path).catch(() => undefined);
    console.error("[messages] could not save voice message:", error);
    return no("The recording could not be sent. Please try again.", 500);
  }
  revalidatePath(`/community/messages/${recipientId}`);
  revalidatePath("/community/messages");
  return NextResponse.json({ ok: true });
}
