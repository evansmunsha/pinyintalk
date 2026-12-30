import type { Metadata } from "next";

// The page itself runs in the browser, so its title for search engines is here.
export const metadata: Metadata = {
  title: "Create a free account",
  description: "Make a free Pinyin Talk account: save phrases, hear the tones, review them, and practise speaking Mandarin with Mei. For people aged 18 and older.",
  alternates: { canonical: "/signup" },
};

export default function SignUpLayout({ children }: { children: React.ReactNode }) {
  return children;
}
