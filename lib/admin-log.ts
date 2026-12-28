import "server-only";
import { notFound } from "next/navigation";
import { isMistakeReportAdmin } from "@/lib/admin";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

// Writes one line in the admin's activity log. A failed log never stops the action itself.
export async function logAdmin(action: string, detail: string): Promise<void> {
  try {
    await prisma.adminLog.create({ data: { action, detail: detail.slice(0, 500) } });
  } catch (error) {
    console.error("[admin] could not write the activity log:", error instanceof Error ? error.name : "unknown");
  }
}

// Permission check for every admin page. Other people see the normal "not found" page,
// so they do not even learn that the page exists.
export async function requireAdmin(): Promise<string> {
  const userId = await requireUserId();
  if (!(await isMistakeReportAdmin(userId))) notFound();
  return userId;
}
