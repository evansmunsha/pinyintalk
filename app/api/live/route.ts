import { z } from "zod";
import { after } from "next/server";
import { markActive } from "@/lib/active-mark";
import { auth } from "@/lib/auth";
import { liveAnswer } from "@/lib/live-stamps";

const NO_STORE = { "Cache-Control": "private, no-store" };
const pathSchema = z.string().max(300).startsWith("/");

// "Did anything change?" components/LiveUpdates.tsx asks this again and again, so it only reads a few small numbers.
// It never gives words, names or messages, and every number is about the signed in person only.
export async function GET(request: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return Response.json({ error: "Please sign in." }, { status: 401, headers: NO_STORE });
  const path = pathSchema.safeParse(new URL(request.url).searchParams.get("path"));
  if (!path.success) return Response.json({ error: "Invalid page." }, { status: 400, headers: NO_STORE });
  after(() => markActive(userId));
  try {
    return Response.json(await liveAnswer(userId, path.data), { headers: NO_STORE });
  } catch (error) {
    // The page asks again later, and waits longer.
    console.error("[live] could not read:", error instanceof Error ? error.name : "unknown");
    return Response.json({ error: "Please try again later." }, { status: 503, headers: NO_STORE });
  }
}
