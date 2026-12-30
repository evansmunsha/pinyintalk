import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { rateLimitAllows, rateLimitClear, rateLimitHit } from "./db-rate-limit";
import { isSessionValid, isSuspended } from "./account-state";
import { lockOf } from "./age-lock";
import prisma from "./prisma";

const SIGNIN_WINDOW_MS = 15 * 60 * 1000;

// Tells the sign in form that the person tried too many times.
export class TooManyTries extends CredentialsSignin {
  code = "too_many_tries";
}

// Tells the sign in form that the admin suspended this account.
export class AccountSuspended extends CredentialsSignin {
  code = "suspended";
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const email =
          typeof credentials?.email === "string"
            ? credentials.email.trim().toLowerCase()
            : "";
        const password =
          typeof credentials?.password === "string" ? credentials.password : "";

        if (!email || !password) {
          return null;
        }

        // At most 5 wrong tries per email and 20 per network address in 15 minutes.
        // The check is here, not in the form, so nobody can go around the form.
        const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
        const emailKey = `signin:email:${email}`;
        const ipKey = `signin:ip:${ip}`;
        const allowed = await Promise.all([rateLimitAllows(emailKey, 5), rateLimitAllows(ipKey, 20)]);
        if (allowed.includes(false)) throw new TooManyTries();
        const countWrongTry = () => Promise.all([rateLimitHit(emailKey, SIGNIN_WINDOW_MS), rateLimitHit(ipKey, SIGNIN_WINDOW_MS)]);

        const user = await prisma.user.findUnique({
          where: { email },
          select: { id: true, email: true, name: true, password: true },
        });

        if (!user) {
          await countWrongTry();
          return null;
        }

        const isPasswordValid = await compare(password, user.password);

        if (!isPasswordValid) {
          await countWrongTry();
          return null;
        }

        await rateLimitClear(emailKey);
        // Checked only after the right password, so strangers learn nothing about an account.
        if (await isSuspended(user.id)) throw new AccountSuspended();

        return {
          id: user.id,
          email: user.email,
          name: user.name,
        };
      },
    }),
  ],
  pages: {
    signIn: "/signin",
    error: "/signin",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.signedInAt = Date.now();
        return token;
      }
      // Security step: returning null ends this sign in. See lib/account-state.ts.
      const signedInAt = typeof token.signedInAt === "number" ? token.signedInAt : 0;
      return (await isSessionValid(String(token.id), signedInAt)) ? token : null;
    },
    async session({ session, token }) {
      if (session.user) {
        const id = String(token.id);
        // Permission check: an account that is locked because the person is under 18 counts as nobody. So every page, action and
        // route refuses it by itself. Only the page /locked reads "lockedId".
        const locked = await lockOf(id);
        session.user.id = locked ? "" : id;
        if (locked) session.lockedId = id;
      }
      return session;
    },
  },
});
