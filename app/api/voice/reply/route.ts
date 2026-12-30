import { NextResponse } from "next/server";
import { z } from "zod";
import { GEMINI_MODEL } from "@/lib/ai/config";
import { aiErrorResponse } from "@/lib/gemini";
import { askMei } from "@/lib/mei/reply";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { isMistakeReportAdmin } from "@/lib/admin";
import { voiceUserId } from "@/lib/voiceAuth";

const bodySchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "model"]), text: z.string().trim().min(1).max(500) }))
    .min(1)
    .max(12),
});

// Voice-test reply: no database needed. Same two-part rule as the main Mei chat.
export async function POST(request: Request) {
  // Permission check: no page uses this any more, and these answers were not counted in the daily messages with Mei.
  // So only the admin may still call it, for tests.
  const userId = await voiceUserId();
  if (!userId || !(await isMistakeReportAdmin(userId))) return NextResponse.json({ error: "Not found." }, { status: 404 });
  // Each reply costs money, so it is limited per person.
  const limit = await rateLimitTake(`voice-reply:${userId}`, 30, 60 * 60_000);
  if (!limit.allowed) return NextResponse.json({ error: "Too many tries. Please wait and try again." }, { status: 429 });
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || parsed.data.messages.at(-1)?.role !== "user") {
    return NextResponse.json({ error: "Invalid message." }, { status: 400 });
  }

  try {
    return NextResponse.json({ reply: await askMei(parsed.data.messages, []) });
  } catch (error) {
    return aiErrorResponse("voice/reply", GEMINI_MODEL, error);
  }
}
