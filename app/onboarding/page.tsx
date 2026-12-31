import type { Metadata } from "next";
import Link from "next/link";
import { Bi } from "@/components/Bi";
import { PhraseForm } from "@/components/PhraseForm";
import { WatchCard } from "@/components/WelcomeVideo";
import { placeVideo } from "@/lib/welcome-videos";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { T } from "@/lib/ui-text";

export const metadata: Metadata = { title: "Welcome", robots: { index: false, follow: false } };

// The first page after sign up. It says what the app is for and asks for a few known phrases.
export default async function OnboardingPage() {
  const userId = await requireUserId();
  const [phrases, video] = await Promise.all([prisma.phrase.findMany({ where: { userId }, select: { pinyin: true } }), placeVideo(userId, "welcome")]);

  return (
    <main className="mx-auto w-full max-w-md space-y-6 px-4 py-8">
      <section className="card">
        <h1><Bi label={{ py: "Huānyíng lái dào Pinyin Talk", en: "Welcome to Pinyin Talk" }} reportable={false} /></h1>
        <ul className="mt-3 space-y-3">
          <li><Bi label={{ py: "Bǎocún nǐ huì de duǎnyǔ", en: "Save the phrases you know" }} reportable={false} /></li>
          <li><Bi label={{ py: "Tīng yī tīng, fùxí tāmen", en: "Hear them and review them" }} reportable={false} /></li>
          <li><Bi label={{ py: "Gēn Mei liànxí shuōhuà", en: "Practise speaking with Mei" }} reportable={false} /></li>
        </ul>
      </section>
      {video && <WatchCard video={video} />}
      <div className="space-y-2">
        <h2 className="text-page"><Bi label={T.onboardingTitle} align="start" /></h2>
        <p className="text-stone-600"><Bi label={T.onboardingHelp} align="start" /></p>
      </div>
      <PhraseForm existing={phrases.map((p) => p.pinyin)} showStarters />
      <Link href="/dashboard" className="button w-full">
        <Bi label={phrases.length ? T.continue : T.skip} />
      </Link>
    </main>
  );
}
