import "server-only";
import { createHash, randomBytes } from "node:crypto";
import prisma from "@/lib/prisma";
import { sendEmailChangeLink, sendEmailCheckLink } from "@/lib/email";
import { ifReady } from "@/lib/new-tables";
import { getSiteUrl } from "@/lib/site";

// Email checking: proving that an email address really belongs to the person.

export const EMAIL_CHECK_ERROR = "Please confirm your email first. Open Me, Settings, Account and security.";
const LINK_HOURS = 24;

// Only a hash is stored, so a stolen database does not give working links.
export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// "checked", "unchecked", or "off" while the new tables are not in the database.
export async function getEmailStatus(userId: string): Promise<"checked" | "unchecked" | "off"> {
  const user = await ifReady(
    () => prisma.user.findUnique({ where: { id: userId }, select: { email: true, emailVerification: { select: { email: true } } } }),
    "off" as const,
  );
  if (user === "off" || !user) return "off";
  return user.emailVerification?.email === user.email ? "checked" : "unchecked";
}

// Permission check before posting or inviting. It stops fake accounts from writing to others.
// It only blocks when EMAIL_CHECK_REQUIRED is "true", so nobody is locked out before emails work.
export async function emailCheckBlocks(userId: string): Promise<boolean> {
  if (process.env.EMAIL_CHECK_REQUIRED?.trim().toLowerCase() !== "true") return false;
  return (await getEmailStatus(userId)) === "unchecked";
}

// Makes a one-time link and emails it. Older links of the same kind stop working.
export async function sendEmailLink(userId: string, email: string, purpose: "verify" | "change"): Promise<{ ok: true } | { ok: false; error: string }> {
  const token = randomBytes(32).toString("hex");
  await prisma.$transaction([
    prisma.emailToken.deleteMany({ where: { userId, purpose } }),
    prisma.emailToken.create({ data: { userId, email, purpose, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + LINK_HOURS * 60 * 60 * 1000) } }),
  ]);
  const url = `${getSiteUrl()}/verify-email?token=${token}`;
  return purpose === "verify" ? sendEmailCheckLink(email, url) : sendEmailChangeLink(email, url);
}
