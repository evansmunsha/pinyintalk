import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { isMistakeReportAdmin } from "@/lib/admin";
import { startOfDay } from "@/lib/app-day";
import { EMAIL_GRACE_DAYS, EMAIL_RULE_DAY } from "@/lib/config";
import prisma from "@/lib/prisma";
import { emailsReady, sendEmailChangeLink, sendEmailCheckLink } from "@/lib/email";
import { ifReady } from "@/lib/new-tables";
import { getSiteUrl } from "@/lib/site";

// Email checking: proving that an email address really belongs to the person.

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

// "ask": show the banner. "blocked": this person cannot write to other people yet. "from": the day an older account is blocked too.
export type EmailRule = { ask: boolean; blocked: boolean; from: Date | null };

// The rule for one person who has not confirmed their email. It stops fake accounts from writing to others.
// - Emails are not set up on the server: nobody is asked and nobody is blocked, because nobody could ever confirm.
// - EMAIL_CHECK_REQUIRED is "false": everybody is only asked. The admin and teachers are never blocked.
// - Otherwise new accounts are blocked at once. Older ones get some days, counted from EMAIL_CHECK_FROM.
//   While that setting is empty they are only asked. The day that divides old from new is then EMAIL_RULE_DAY in lib/config.ts.
export async function emailRule(userId: string): Promise<EmailRule> {
  const none = { ask: false, blocked: false, from: null };
  if (!emailsReady()) return none;
  const user = await ifReady(
    () => prisma.user.findUnique({ where: { id: userId }, select: { email: true, role: true, createdAt: true, emailVerification: { select: { email: true } } } }),
    null,
  );
  if (!user || user.emailVerification?.email === user.email) return none;
  const asked = { ...none, ask: true };
  if (process.env.EMAIL_CHECK_REQUIRED?.trim().toLowerCase() === "false" || user.role === "teacher" || (await isMistakeReportAdmin(userId))) return asked;

  const start = startOfDay(process.env.EMAIL_CHECK_FROM?.trim() ?? "");
  if (user.createdAt >= (start ?? startOfDay(EMAIL_RULE_DAY)!)) return { ...asked, blocked: true };
  if (!start) return asked;
  const from = new Date(start.getTime() + EMAIL_GRACE_DAYS * 86_400_000);
  return from <= new Date() ? { ...asked, blocked: true } : { ...asked, from };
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
