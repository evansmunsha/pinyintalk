import "server-only";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { REAPPLY_DAYS } from "@/lib/teacher-options";

// The Native speaker badge. A person asks for it under Settings, Profile, with one short voice note.
// Only the admin can give it (see app/actions/admin.ts). Until then the person keeps the level badge.

// Where the voice note is kept in the private audio store. One file for each person; a new one replaces the old one.
export const nativeProofPath = (userId: string) => `native-proof/${userId}.wav`;

export type NativeState = {
  /** "ask": may ask now. "wait": was told no a short time ago. */
  step: "ask" | "waiting" | "wait" | "badge";
  /** The admin's words after a no. */
  message: string | null;
  /** The day the person may ask again. */
  until: string | null;
};

// Works out what to show under Settings, Profile. The server uses the same answer before it accepts a request.
export async function nativeState(userId: string, hasBadge: boolean): Promise<NativeState> {
  if (hasBadge) return { step: "badge", message: null, until: null };
  const request = await ifReady(() => prisma.nativeSpeakerRequest.findUnique({ where: { userId }, select: { status: true, message: true, reviewedAt: true } }), null);
  if (request?.status === "waiting") return { step: "waiting", message: null, until: null };
  const again = request?.status === "declined" && request.reviewedAt ? new Date(request.reviewedAt.getTime() + REAPPLY_DAYS * 86_400_000) : null;
  const mustWait = again !== null && again > new Date();
  return {
    step: mustWait ? "wait" : "ask",
    message: request?.status === "declined" ? request.message : null,
    until: mustWait ? again.toLocaleDateString("en", { day: "numeric", month: "long" }) : null,
  };
}

// The message for a person who may not ask now, or null when they may.
export function nativeProblem(state: NativeState): string | null {
  if (state.step === "badge") return "You already have this badge.";
  if (state.step === "waiting") return "Your request is already waiting for the admin.";
  if (state.step === "wait") return `You can ask again after ${state.until}.`;
  return null;
}

// True when the new table is in the database.
export async function nativeRequestsReady(): Promise<boolean> {
  return ifReady(async () => { await prisma.nativeSpeakerRequest.count(); return true; }, false);
}

