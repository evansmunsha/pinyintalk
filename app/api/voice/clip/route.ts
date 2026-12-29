import { gzipSync } from "node:zlib";
import { NextResponse } from "next/server";
import { z } from "zod";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { isMistakeReportAdmin } from "@/lib/admin";
import { findOrMakeClip, readClip, whereIsClip, withoutSilence } from "@/lib/speech-clips";
import { voiceAllowed, voiceUserId } from "@/lib/voiceAuth";

const wanted = z.object({ text: z.string().trim().min(1).max(300), lang: z.enum(["zh", "en"]).default("zh") });

// One phrase as sound. The browser keeps it for an hour, so the next tap needs no internet at all.
// Without the header "X-Make" only a saved clip is given (used to load quietly before a tap, it never costs anything).
export async function GET(request: Request) {
  if (!(await voiceAllowed())) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const query = new URL(request.url).searchParams;
  const parsed = wanted.safeParse({ text: query.get("text"), lang: query.get("lang") ?? undefined });
  if (!parsed.success) return NextResponse.json({ error: "Invalid text." }, { status: 400 });
  const { text, lang } = parsed.data;

  const place = await whereIsClip(text, lang);
  if (place.wrong) {
    // Only the admin may still hear a wrong sound, on the page "Check the sounds".
    const userId = query.has("check") ? await voiceUserId() : null;
    if (!userId || !(await isMistakeReportAdmin(userId))) {
      return NextResponse.json({ error: "This sound is being repaired." }, { status: 410, headers: { "Cache-Control": "no-store" } });
    }
  }

  const headers: Record<string, string> = { "Cache-Control": "private, max-age=3600", ETag: `"${place.path}"` };
  if (request.headers.get("if-none-match")?.replace(/^W\//, "") === headers.ETag) return new Response(null, { status: 304, headers });

  let wav = await readClip(place.path);
  if (!wav) {
    if (!request.headers.has("x-make")) return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
    // Making a clip costs money: at most 40 a minute for each person, counted in the database.
    const limit = await rateLimitTake(`voice-speak:${(await voiceUserId()) ?? "local"}`, 40, 60_000);
    if (!limit.allowed) {
      return NextResponse.json({ error: "Too many voice requests. Please try again in a moment." }, { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } });
    }
    const answer = await findOrMakeClip(text, lang);
    if ("problem" in answer) return answer.problem;
    wav = answer.clip.wav;
    headers.ETag = `"${answer.clip.path}"`;
  }

  const sound = withoutSilence(wav);
  headers["Content-Type"] = "audio/wav";
  // A smaller download when the browser can unpack it.
  if (/\bgzip\b/.test(request.headers.get("accept-encoding") ?? "")) {
    const small = gzipSync(sound);
    return new Response(new Uint8Array(small), { headers: { ...headers, "Content-Encoding": "gzip", "Content-Length": String(small.length), Vary: "Accept-Encoding" } });
  }
  return new Response(new Uint8Array(sound), { headers: { ...headers, "Content-Length": String(sound.length) } });
}
