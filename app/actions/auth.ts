"use server";

import { createHash, randomBytes } from "crypto";
import { headers } from "next/headers";
import { after } from "next/server";
import { hash } from "bcryptjs";
import prisma from "@/lib/prisma";
import { AccountSuspended, signIn, signOut, TooManyTries } from "@/lib/auth";
import { AuthError } from "next-auth";
import { z } from "zod";
import { rateLimitAllows, rateLimitHit, rateLimitTake } from "@/lib/db-rate-limit";
import { sendPasswordResetEmail } from "@/lib/email";
import { endOldSessions } from "@/lib/account-state";
import { saveAdult } from "@/lib/adult";
import { lockAccount } from "@/lib/age-lock";
import { saysUnder18 } from "@/lib/age-text";
import { sendEmailLink } from "@/lib/email-check";
import { isMissingTable } from "@/lib/new-tables";
import { returnPath } from "@/lib/return-path";
import { containsContact } from "@/lib/contact-details";
import { containsLink } from "@/lib/links";
import { getSiteUrl } from "@/lib/site";

const RESET_WINDOW_MS = 60 * 60 * 1000; // one hour
// Many phones can share one network address, so this number is not small. It only stops machines.
const SIGNUPS_PER_HOUR = 20;

async function clientIp(): Promise<string> {
  const store = await headers();
  return store.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

const signUpSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().toLowerCase().email("Invalid email address").max(254),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
  acceptTerms: z.preprocess(
    (value) => (value === "on" || value === true ? "on" : undefined),
    // Without the tick nobody gets an account. The check is here on the server too, so nobody can go around the form.
    z.literal("on", { error: "Please tick the box: I am 18 or older and I accept the terms." })
  ),
});

const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email address").max(254),
  password: z.string().min(1, "Password is required"),
});

type AuthState = {
  error?: string;
  success?: boolean;
  sent?: boolean;
} | null;

function getErrorCode(error: unknown): string | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code;
  }

  return undefined;
}

function isDatabaseUnavailable(error: unknown) {
  return (
    getErrorCode(error) === "P1001" ||
    (error instanceof Error &&
      /P1001|Can't reach database server/i.test(error.message))
  );
}

function logAuthError(message: string, error: unknown) {
  console.error(message, {
    name: error instanceof Error ? error.name : "UnknownError",
    code: getErrorCode(error),
    authType: error instanceof AuthError ? error.type : undefined,
  });
}

export async function signUpAction(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const validatedFields = signUpSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    acceptTerms: formData.get("acceptTerms"),
  });

  if (!validatedFields.success) {
    return {
      error: validatedFields.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const { name, email, password } = validatedFields.data;
  // A new account is never a teacher yet, so its name may not be a web link. Contact details are not allowed either.
  if (containsLink(name)) return { error: "Please write a name without a web link." };
  if (containsContact(name)) return { error: "Please write your name here, not an email address or a phone number." };

  try {
    // Security step: without a limit, a machine could make thousands of accounts or test which emails have one.
    if (!(await rateLimitTake(`signup:ip:${await clientIp()}`, SIGNUPS_PER_HOUR, 60 * 60 * 1000)).allowed) {
      return { error: "Too many tries. Please wait a few minutes and try again." };
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      return { error: "An account with this email already exists." };
    }

    const hashedPassword = await hash(password, 12);

    const created = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
      },
      select: { id: true },
    });
    // The tick box also says "I am 18 or older". A problem here never stops the sign up: the person is then asked again in the app.
    await saveAdult(created.id).catch((error) => logAuthError("[auth] The tick for 18 could not be saved", error));
    // A name like "Anna, 15 years old" is a clear sign. Then the account is locked at once. See lib/age-lock.ts.
    if (saysUnder18(name)) await lockAccount(created.id, "text:name").catch((error) => logAuthError("[auth] The account could not be locked", error));
    // The "confirm your email" link is sent after the page answers, so sign up stays fast.
    after(async () => {
      try {
        await sendEmailLink(created.id, email, "verify");
      } catch (error) {
        if (!isMissingTable(error)) console.error("[auth] could not send email check:", error);
      }
    });
  } catch (error) {
    logAuthError("[auth] Account creation failed", error);

    if (getErrorCode(error) === "P2002") {
      return { error: "An account with this email already exists." };
    }

    if (isDatabaseUnavailable(error)) {
      return {
        error: "We can't reach the account database right now. Please try again later.",
      };
    }

    return {
      error: "We couldn't create your account. Please try again.",
    };
  }

  try {
    const redirectUrl = await signIn("credentials", {
      email,
      password,
      redirect: false,
      redirectTo: "/onboarding",
    });

    if (
      !redirectUrl ||
      new URL(redirectUrl, "http://localhost").searchParams.has("error")
    ) {
      return {
        error:
          "Your account was created, but automatic sign-in failed. Please use Sign in.",
      };
    }

    return { success: true };
  } catch (error) {
    logAuthError("[auth] Account created but automatic sign-in failed", error);
    return {
      error:
        "Your account was created, but automatic sign-in failed. Please use Sign in.",
    };
  }
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

export async function signInAction(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const validatedFields = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validatedFields.success) {
    return {
      error: validatedFields.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const { email, password } = validatedFields.data;
  // The limit on wrong tries is checked in lib/auth.ts, inside the sign in itself.
  try {
    await signIn("credentials", {
      email,
      password,
      // Back to the page the person wanted to open, when it is a safe one.
      redirectTo: returnPath(formData.get("next")) ?? "/dashboard",
    });

    return { success: true };
  } catch (error) {
    if (error instanceof AuthError) {
      if (error instanceof TooManyTries) {
        return { error: "Too many tries. Please wait a few minutes and try again." };
      }
      if (error instanceof AccountSuspended) {
        return { error: "This account is suspended. Please contact us if you think this is a mistake." };
      }
      logAuthError("[auth] Sign-in failed", error);
      switch (error.type) {
        case "CredentialsSignin":
          return { error: "Invalid email or password" };
        default:
          return { error: "We couldn't sign you in right now. Please try again." };
      }
    }
    throw error;
  }
}

// ---------- Password reset ----------

const forgotSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email address").max(254),
});

const resetSchema = z.object({
  token: z.string().min(20).max(200),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
});

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

// Step 1: "Forgot password" form. Always answers with the same friendly message
// so strangers cannot learn which emails have accounts.
export async function requestPasswordResetAction(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const validated = forgotSchema.safeParse({ email: formData.get("email") });
  if (!validated.success) {
    return { error: validated.error.issues[0]?.message ?? "Invalid input" };
  }

  const { email } = validated.data;
  const emailKey = `reset:email:${email}`;
  const ipKey = `reset:ip:${await clientIp()}`;

  // Database-backed limits: 3 requests per email, 10 per network address, per hour.
  const [emailAllowed, ipAllowed] = await Promise.all([
    rateLimitAllows(emailKey, 3),
    rateLimitAllows(ipKey, 10),
  ]);
  if (!emailAllowed || !ipAllowed) {
    // Same message as success on purpose: never reveal account details or limits.
    return { sent: true };
  }

  try {
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (user) {
      // Old links stop working the moment a new one is requested.
      await prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      });

      const token = randomBytes(32).toString("hex");
      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: sha256(token),
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });

      // Sent after the answer. Otherwise a slower answer would show that the email has an account.
      after(async () => {
        const sent = await sendPasswordResetEmail(email, `${getSiteUrl()}/reset-password?token=${token}`);
        if (!sent.ok) console.error("[auth] reset email not sent:", sent.error);
      });
    }
  } catch (error) {
    console.error("[auth] password reset request failed:", error);
  }

  await Promise.all([
    rateLimitHit(emailKey, RESET_WINDOW_MS),
    rateLimitHit(ipKey, RESET_WINDOW_MS),
  ]);

  return { sent: true };
}

// Step 2: "Choose a new password" form on /reset-password.
export async function resetPasswordAction(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const validated = resetSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
  });
  if (!validated.success) {
    return { error: validated.error.issues[0]?.message ?? "Invalid input" };
  }

  const tokenHash = sha256(validated.data.token);
  try {
    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, usedAt: true, expiresAt: true },
    });

    if (!record || record.usedAt || record.expiresAt.getTime() <= Date.now()) {
      return { error: "This reset link is not valid anymore. Please ask for a new one." };
    }

    const hashedPassword = await hash(validated.data.password, 12);
    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: record.userId }, data: { password: hashedPassword }, select: { id: true } });
      await tx.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } });
      // Every other outstanding link for this person also stops working.
      await tx.passwordResetToken.updateMany({
        where: { userId: record.userId, usedAt: null, id: { not: record.id } },
        data: { usedAt: new Date() },
      });
    });


    // Security step: after a reset, every device must sign in again.
    await endOldSessions(record.userId);
    return { success: true };
  } catch (error) {
    console.error("[auth] password reset failed:", error);
    return { error: "The password could not be changed. Please try again." };
  }
}

