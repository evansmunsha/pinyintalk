import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

// Returns the signed-in user's id or sends them to sign in.
// The stop on the way clears an old cookie, see app/api/session/end.
export async function requireUserId(): Promise<string> {
  const session = await auth();
  if (session?.lockedId) redirect("/locked");
  if (!session?.user?.id) redirect("/api/session/end");
  return session.user.id;
}

// Only for the page /locked and its form: the id of a person whose account is locked. Everybody else goes to the app.
export async function requireLockedUserId(): Promise<string> {
  const session = await auth();
  if (!session?.lockedId) redirect(session?.user?.id ? "/dashboard" : "/api/session/end");
  return session.lockedId;
}
