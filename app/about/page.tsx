import type { Metadata } from "next";
import { AppLogo } from "@/components/AppLogo";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { ContactEmail } from "@/components/ContactEmail";
import { FounderPhoto } from "@/components/FounderPhoto";
import { KindWords } from "@/components/KindWords";
import { SiteFooter } from "@/components/SiteFooter";
import { StoryLines } from "@/components/StoryLines";
import { getSiteUrl, SHARE_IMAGE } from "@/lib/site";
import { ABOUT_FOR_WHOM, ABOUT_INTRO, ABOUT_STORY, EVANS_PINYIN } from "@/lib/about-story";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: "About Pinyin Talk",
  description: "The story behind Pinyin Talk: a Mandarin learning app for spoken practice, memory review, and a patient AI partner.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About Pinyin Talk",
    description: "The story behind Pinyin Talk: a Mandarin learning app for spoken practice and memory review.",
    url: `${siteUrl}/about`,
    siteName: "Pinyin Talk",
    type: "website",
    images: [SHARE_IMAGE],
  },
};

// The About page: who made the app and why. The words are in lib/about-story.ts.
export default function AboutPage() {
  const card = "space-y-4 rounded-lg bg-white p-5 shadow-sm";
  return (
    <>
    <header className="mx-auto max-w-3xl px-4 pt-6"><AppLogo /><div><BackLink href="/" /></div></header>
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 text-stone-700">
      <header className="space-y-2">
        <h1 className="text-page font-bold text-teal-700"><Bi label={{ py: "Guānyú Pinyin Talk", en: "About Pinyin Talk" }} /></h1>
        <p className="text-help text-stone-500"><Bi label={{ py: `${EVANS_PINYIN} zuò de`, en: "Created by Evans Munsha" }} reportable={false} /></p>
      </header>

      <section className={card}>
        <FounderPhoto />
        <StoryLines lines={ABOUT_INTRO} />
      </section>

      <section className={card}>
        <h2 className="text-section font-semibold text-stone-800"><Bi label={{ py: "Wǒmen de gùshi", en: "Our story" }} reportable={false} /></h2>
        {ABOUT_STORY.map((lines) => <StoryLines key={lines[0].en} lines={lines} />)}
      </section>

      <section className={card}>
        <h2 className="text-section font-semibold text-stone-800"><Bi label={{ py: "Zhège yìngyòng shì gěi shéi de", en: "Who it is for" }} reportable={false} /></h2>
        {ABOUT_FOR_WHOM.map((lines) => <StoryLines key={lines[0].en} lines={lines} />)}
      </section>

      <KindWords sectionClass={card} cardClass="app-quote" />

      <section className={card}>
        <h2 className="text-section font-semibold text-stone-800"><Bi label={{ py: "Liánxì", en: "Contact" }} /></h2>
        <p><ContactEmail /></p>
      </section>
    </main>
    <SiteFooter />
    </>
  );
}
