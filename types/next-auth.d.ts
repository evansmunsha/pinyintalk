import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    /** Only for an account that is locked because the person is under 18. Then user.id is empty. See lib/age-lock.ts. */
    lockedId?: string;
    user: {
      id: string;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
  }
}
