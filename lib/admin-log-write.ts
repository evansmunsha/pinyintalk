import "server-only";
import prisma from "@/lib/prisma";

// Writes one line in the admin's activity log. A failed log never stops the action itself.
// It is apart from lib/admin-log.ts, so lib/age-lock.ts (used by the sign in) can write a line too.
export async function logAdmin(action: string, detail: string): Promise<void> {
  try {
    await prisma.adminLog.create({ data: { action, detail: detail.slice(0, 500) } });
  } catch (error) {
    console.error("[admin] could not write the activity log:", error instanceof Error ? error.name : "unknown");
  }
}
