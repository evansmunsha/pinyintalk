"use server";

// Server actions for a person's own account: confirm email, change email, change password, delete account.
import { compare, hash } from "bcryptjs";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { deleteAccountAndFiles } from "@/lib/account-delete";
import { endOldSessions } from "@/lib/account-state";
import { isMistakeReportAdmin } from "@/lib/admin";
import { signIn, signOut } from "@/lib/auth";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { getEmailStatus, hashToken, sendEmailLink } from "@/lib/email-check";
import { KIND_WORDS_TAG } from "@/lib/kind-words";
import { isMissingTable, NOT_READY } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

type Result = { ok: true } | { ok: false; error: string };
const HOUR = 60 * 60 * 1000;

// Security step: important changes need the current password, in case a phone was left open.
// Only 5 tries an hour, so nobody can guess it here.
async function checkPassword(userId: string, password: string): Promise<Result & { email?: string }> {
  const limit = await rateLimitTake(`account-password:${userId}`, 5, HOUR);
  if (!limit.allowed) return { ok: false, error: "Too many tries. Please wait an hour and try again." };
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, password: true } });
  if (!user || !(await compare(password, user.password))) return { ok: false, error: "Your current password is not right." };
  return { ok: true, email: user.email };
}

// Sends the "confirm your email" link again. At most 3 an hour, because emails cost money.
export async function sendEmailCheckAction(): Promise<Result> {
  const userId = await requireUserId();
  try {
    const status = await getEmailStatus(userId);
    if (status === "off") return { ok: false, error: NOT_READY };
    if (status === "checked") return { ok: true };
    const limit = await rateLimitTake(`email-check:${userId}`, 3, HOUR);
    if (!limit.allowed) return { ok: false, error: "We already sent you a link. Please check your email, or try again in an hour." };
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true } });
    return await sendEmailLink(userId, user.email, "verify");
  } catch (error) {
    console.error("[account] could not send email check:", error);
    return { ok: false, error: "The email could not be sent." };
  }
}

// Asks for a new email. Nothing changes until the link in the new inbox is opened.
export async function changeEmailAction(input: unknown): Promise<Result> {
  const userId = await requireUserId();
  const parsed = z.object({ email: z.string().trim().toLowerCase().email().max(254), password: z.string().min(1).max(200) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please type a real email address and your password." };
  try {
    // The admin is found by email, so changing it here would lock the admin out of the admin pages.
    if (await isMistakeReportAdmin(userId)) return { ok: false, error: "The admin email is set on the server. Change ADMIN_EMAIL there first." };
    const check = await checkPassword(userId, parsed.data.password);
    if (!check.ok) return check;
    if (check.email === parsed.data.email) return { ok: false, error: "This is already your email." };
    const limit = await rateLimitTake(`email-change:${userId}`, 3, 24 * HOUR);
    if (!limit.allowed) return { ok: false, error: "You can ask for a new email 3 times a day. Please try tomorrow." };
    const taken = await prisma.user.findUnique({ where: { email: parsed.data.email }, select: { id: true } });
    if (taken) return { ok: false, error: "This email cannot be used." };
    return await sendEmailLink(userId, parsed.data.email, "change");
  } catch (error) {
    if (isMissingTable(error)) return { ok: false, error: NOT_READY };
    console.error("[account] could not start email change:", error);
    return { ok: false, error: "Your email could not be changed. Please try again." };
  }
}

// The button on /verify-email. The link itself only opens a page, because some
// email programs open every link by themselves to check it.
export async function confirmEmailAction(token: string): Promise<Result> {
  const badLink = { ok: false as const, error: "This link is not valid anymore. Please ask for a new one." };
  if (typeof token !== "string" || token.length < 20 || token.length > 200) return badLink;
  try {
    const record = await prisma.emailToken.findUnique({ where: { tokenHash: hashToken(token) }, select: { id: true, userId: true, email: true, purpose: true, usedAt: true, expiresAt: true } });
    if (!record || record.usedAt || record.expiresAt.getTime() <= Date.now()) return badLink;
    const done = await prisma.$transaction(async (tx) => {
      // Marking the link first means it works only once, even with two taps at the same moment.
      const used = await tx.emailToken.updateMany({ where: { id: record.id, usedAt: null }, data: { usedAt: new Date() } });
      if (!used.count) return false;
      const user = await tx.user.findUniqueOrThrow({ where: { id: record.userId }, select: { email: true } });
      if (record.purpose === "change") await tx.user.update({ where: { id: record.userId }, data: { email: record.email }, select: { id: true } });
      else if (user.email !== record.email) return false;
      await tx.emailVerification.upsert({ where: { userId: record.userId }, create: { userId: record.userId, email: record.email }, update: { email: record.email, verifiedAt: new Date() } });
      return true;
    });
    if (!done) return badLink;
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return { ok: false, error: "This email cannot be used." };
    console.error("[account] could not confirm email:", error);
    return { ok: false, error: "Your email could not be confirmed. Please try again." };
  }
}

// Changes the password, signs out all other devices, and keeps this one signed in.
export async function changePasswordAction(input: unknown): Promise<Result> {
  const userId = await requireUserId();
  const parsed = z.object({ current: z.string().min(1).max(200), next: z.string().min(8).max(200) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "The new password needs at least 8 characters." };
  try {
    const check = await checkPassword(userId, parsed.data.current);
    if (!check.ok) return check;
    await prisma.user.update({ where: { id: userId }, data: { password: await hash(parsed.data.next, 12) }, select: { id: true } });
    await endOldSessions(userId);
    await signIn("credentials", { email: check.email, password: parsed.data.next, redirect: false });
    return { ok: true };
  } catch (error) {
    console.error("[account] could not change password:", error);
    return { ok: false, error: "Your password could not be changed. Please try again." };
  }
}

// Deletes the account for good, with all recordings and pictures.
export async function deleteAccountAction(password: string): Promise<Result> {
  const userId = await requireUserId();
  if (typeof password !== "string" || !password) return { ok: false, error: "Please type your password." };
  try {
    if (await isMistakeReportAdmin(userId)) return { ok: false, error: "The admin account cannot be deleted here." };
    const check = await checkPassword(userId, password);
    if (!check.ok) return check;
    await deleteAccountAndFiles(userId);
    // Their kind words leave the first page and the About page too.
    updateTag(KIND_WORDS_TAG);
    revalidatePath("/", "layout");
  } catch (error) {
    console.error("[account] could not delete account:", error);
    return { ok: false, error: "Your account could not be deleted. Please try again." };
  }
  await signOut({ redirectTo: "/" });
  return { ok: true };
}
