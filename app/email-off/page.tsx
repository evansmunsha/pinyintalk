import type { Metadata } from "next";
import { AppLogo } from "@/components/AppLogo";
import { FollowEmailOff } from "@/components/FollowEmailOff";
import { V0Pair } from "@/components/V0Pair";
import { FOLLOW_EMAIL } from "@/lib/ui-text";

export const metadata: Metadata = { title: "Emails about followers", robots: { index: false, follow: false }, referrer: "no-referrer" };

// Opened from "Turn these emails off" at the end of an email about a new follower. It works without signing in.
export default async function EmailOffPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { u, t } = await searchParams;
  return (
    <main className="auth-wrap auth-page">
      <AppLogo />
      <div className="card auth-card">
        <h1><V0Pair {...FOLLOW_EMAIL.page} /></h1>
        <FollowEmailOff userId={typeof u === "string" ? u : ""} signature={typeof t === "string" ? t : ""} />
      </div>
    </main>
  );
}
