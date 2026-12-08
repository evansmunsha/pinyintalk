"use server";

import { hash } from "bcryptjs";
import prisma from "@/lib/prisma";
import { signIn, signOut } from "@/lib/auth";
import { AuthError } from "next-auth";
import { z } from "zod";

const signUpSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().toLowerCase().email("Invalid email address").max(254),
  password: z.string().min(8, "Password must be at least 8 characters"),
  acceptTerms: z.preprocess(
    (value) => (value === "on" || value === true ? "on" : undefined),
    z.literal("on")
  ),
});

const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email address").max(254),
  password: z.string().min(1, "Password is required"),
});

type AuthState = {
  error?: string;
  success?: boolean;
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

  try {
    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      return { error: "An account with this email already exists." };
    }

    const hashedPassword = await hash(password, 12);

    await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
      },
      select: { id: true },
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

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo: "/dashboard",
    });

    return { success: true };
  } catch (error) {
    if (error instanceof AuthError) {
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
