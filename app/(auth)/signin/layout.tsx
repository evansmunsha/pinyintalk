import type { Metadata } from "next";

// The page itself runs in the browser, so its title for search engines is here.
export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Pinyin Talk and go on learning Mandarin with pinyin, tones and Mei.",
  alternates: { canonical: "/signin" },
};

export default function SignInLayout({ children }: { children: React.ReactNode }) {
  return children;
}
