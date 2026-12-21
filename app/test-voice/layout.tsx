import { notFound } from "next/navigation";
import { isMistakeReportAdmin } from "@/lib/admin";
import { requireUserId } from "@/lib/session";

// Development tool. Only the admin (ADMIN_EMAIL) may open /test-voice.
// Everyone else sees the normal not-found page.
export default async function TestVoiceLayout({ children }: { children: React.ReactNode }) {
  const userId = await requireUserId();
  if (!(await isMistakeReportAdmin(userId))) notFound();
  return <>{children}</>;
}
