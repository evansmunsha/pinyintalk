import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isMistakeReportAdmin } from "@/lib/admin";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { robots: { index: false, follow: false } };

// Development tool. Only the admin (ADMIN_EMAIL) may open /test-ai.
// Everyone else sees the normal not-found page.
export default async function TestAiLayout({ children }: { children: React.ReactNode }) {
  const userId = await requireUserId();
  if (!(await isMistakeReportAdmin(userId))) notFound();
  return <>{children}</>;
}
