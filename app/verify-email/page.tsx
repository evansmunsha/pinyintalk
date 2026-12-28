import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmEmailButton } from "@/components/ConfirmEmailButton";
import { V0Pair } from "@/components/V0Pair";

export const metadata: Metadata = { title: "Confirm your email", robots: { index: false, follow: false } };

// Opened from the link in the "confirm your email" message.
export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { token } = await searchParams;
  return (
    <main className="auth-wrap auth-page">
      <Link className="brand" href="/">Pinyin<span>Talk</span></Link>
      <div className="card auth-card">
        <h1><V0Pair py="Quèrèn yóuxiāng" en="Confirm your email" /></h1>
        <ConfirmEmailButton token={typeof token === "string" ? token : ""} />
      </div>
    </main>
  );
}
