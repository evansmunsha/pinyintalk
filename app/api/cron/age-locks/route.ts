import { createHash, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { removeOldLockedAccounts } from "@/lib/age-removal";
import { KIND_WORDS_TAG } from "@/lib/kind-words";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const hash = (value: string) => createHash("sha256").update(value).digest();

// Vercel opens this address once a day (vercel.json) and sends the setting CRON_SECRET with it.
// It removes accounts that are locked for 30 days because the person is under 18. Without the right secret it does nothing.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const sent = request.headers.get("authorization") ?? "";
  if (!secret || !timingSafeEqual(hash(sent), hash(`Bearer ${secret}`))) return NextResponse.json({ error: "Not found." }, { status: 404 });
  try {
    const result = await removeOldLockedAccounts();
    if (result.removed) revalidateTag(KIND_WORDS_TAG, { expire: 0 });
    return NextResponse.json(result);
  } catch (error) {
    console.error("[age locks] the daily job failed:", error instanceof Error ? error.name : "unknown");
    return NextResponse.json({ error: "The job failed." }, { status: 500 });
  }
}
