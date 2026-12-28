import { NextResponse } from "next/server";
import { GEMINI_MODEL } from "@/lib/ai/config";
import { isMistakeReportAdmin } from "@/lib/admin";
import { auth } from "@/lib/auth";
import { aiErrorResponse, generateText } from "@/lib/gemini";

const PROMPT =
  "You are Mei, a friendly Mandarin tutor. Reply to the learner saying nǐ hǎo. Answer in pinyin only, with tone marks, then give the English meaning on a new line. Keep it under 30 words.";

// Used only by the admin test page /test-ai.
export async function POST() {
  // Permission check: every call costs money, so only the admin may make it.
  const session = await auth();
  if (!session?.user?.id || !(await isMistakeReportAdmin(session.user.id))) return NextResponse.json({ error: "Not found." }, { status: 404 });
  try {
    const reply = await generateText(PROMPT);
    return NextResponse.json({ reply });
  } catch (error) {
    return aiErrorResponse("ai/test", GEMINI_MODEL, error);
  }
}
