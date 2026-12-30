import "server-only";
import { notFound } from "next/navigation";
import { isMistakeReportAdmin } from "@/lib/admin";
import { requireUserId } from "@/lib/session";

export { logAdmin } from "@/lib/admin-log-write";

// Permission check for every admin page. Other people see the normal "not found" page,
// so they do not even learn that the page exists.
export async function requireAdmin(): Promise<string> {
  const userId = await requireUserId();
  if (!(await isMistakeReportAdmin(userId))) notFound();
  return userId;
}
