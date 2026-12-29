import type { Metadata } from "next";
import { AppLogo } from "@/components/AppLogo";
import { Bi } from "@/components/Bi";
import { ContactEmail } from "@/components/ContactEmail";
import { Pinyin } from "@/components/Pinyin";
import { SiteFooter } from "@/components/SiteFooter";
import { getSiteUrl, SHARE_IMAGE } from "@/lib/site";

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

export default function AboutPage() {
  return (
    <>
    <header className="mx-auto max-w-3xl px-4 pt-6"><AppLogo /></header>
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 text-stone-700">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold text-teal-700"><Bi label={{ py: "Guānyú Pinyin Talk", en: "About Pinyin Talk" }} /></h1>
        <p className="text-sm text-stone-500"><Bi label={{ py: "Wǒ shì Evans Munsha", en: "Created by Evans Munsha" }} /></p>
      </header>

      <section className="rounded-lg bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-4">
          {/*
            PHOTO SLOT — replace the div below with an <Image> tag when ready.
            Suggested size: 96×96px, circular with overflow-hidden rounded-full.
            Example:
              <Image src="/evans.jpg" alt="Evans Munsha" width={96} height={96}
                className="h-24 w-24 rounded-full object-cover flex-none" />
          */}
        </div>
        <p className="text-base leading-7">
          Pinyin Talk was created by Evans Munsha, a person who is passionate about learning Chinese. He loves to learn it and to speak it. He did not build it to compete with other apps.
        </p>
      </section>

      <section className="space-y-4 rounded-lg bg-white p-5 shadow-sm">
        <h2 className="text-2xl font-semibold text-stone-800">Our story</h2>
        <p className="leading-7">
          It began as a tool for himself: a place to keep the Chinese he already knows, and to hear it spoken back to him so he does not forget it. It is his everyday partner for remembering and understanding everything he has learned from other teachers. He comes back to the app, adds the phrases he knows, writes them down, and hears them spoken to him again and again.
        </p>
        <p className="leading-7">
          The app is simple on purpose. It is there to help a learner keep the language alive, especially when there is no teacher or partner nearby. <span className="font-semibold"><Pinyin text="nǐ hǎo" /></span> is a small start, and every return to the app is another chance to listen, speak, and remember.
        </p>
      </section>

      <section className="space-y-4 rounded-lg bg-white p-5 shadow-sm">
        <h2 className="text-2xl font-semibold text-stone-800">Who it is for</h2>
        <p className="leading-7">
          It is for people who study Chinese on their own and have no partner or teacher to speak with. For those who want company, the app lets them find other learners and teachers who can help. For those who would rather not talk to anyone, the app is still there, as a patient partner for learners who study alone, just like the creator.
        </p>
      </section>

      <section className="space-y-2 rounded-lg bg-white p-5 shadow-sm">
        <h2 className="text-2xl font-semibold text-stone-800"><Bi label={{ py: "Liánxì", en: "Contact" }} /></h2>
        <p><ContactEmail /></p>
      </section>
    </main>
    <SiteFooter />
    </>
  );
}
