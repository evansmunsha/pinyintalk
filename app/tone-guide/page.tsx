import type { Metadata } from "next";
import Link from "next/link";
import { AppLogo } from "@/components/AppLogo";
import { Bi } from "@/components/Bi";
import { PageHeader } from "@/components/PageHeader";
import { BadgeKey } from "@/components/CommunityRoleBadge";
import { Pinyin } from "@/components/Pinyin";
import { getSiteUrl, SHARE_IMAGE } from "@/lib/site";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: "Mandarin tones explained",
  description: "A simple guide to the four Mandarin tones and pinyin, with examples and a quick way to practise listening and speaking.",
  alternates: { canonical: "/tone-guide" },
  openGraph: {
    title: "Mandarin tones explained",
    description: "A simple guide to the four Mandarin tones and pinyin, with examples and quick listening practice.",
    url: `${siteUrl}/tone-guide`,
    siteName: "Pinyin Talk",
    type: "article",
    images: [SHARE_IMAGE],
  },
};

// A short public guide to the four tones.
export default function ToneGuidePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-6 px-4 py-8 text-stone-800">
      <AppLogo />
      <PageHeader title={{ py: "Shēngdiào zhǐnán", en: "Mandarin tones guide" }} help={{ py: "Shēngdiào bù tóng, yìsi yě bù tóng", en: "A different tone gives a different meaning." }} />

      <section className="card form-stack">
        <h2><Bi label={{ py: "Sì gè shēngdiào", en: "The four tones" }} reportable={false} /></h2>
        <ul className="form-stack">
          <li><p><Pinyin text="mā" /></p><Bi label={{ py: "Dì yī shēng: gāo, píng", en: "First tone: high and flat." }} reportable={false} /></li>
          <li><p><Pinyin text="má" /></p><Bi label={{ py: "Dì èr shēng: wǎng shàng", en: "Second tone: it goes up." }} reportable={false} /></li>
          <li><p><Pinyin text="mǎ" /></p><Bi label={{ py: "Dì sān shēng: xiān xià, zài shàng", en: "Third tone: it goes down, then up." }} reportable={false} /></li>
          <li><p><Pinyin text="mà" /></p><Bi label={{ py: "Dì sì shēng: hěn kuài wǎng xià", en: "Fourth tone: it falls fast." }} reportable={false} /></li>
        </ul>
      </section>

      <section className="card form-stack">
        <h2><Bi label={{ py: "Pīnyīn wèishénme zhòngyào", en: "Why pinyin matters" }} reportable={false} /></h2>
        <Bi label={{ py: "Pīnyīn gàosu nǐ zěnme shuō", en: "Pinyin shows the sound and the tone of every word." }} reportable={false} />
        <Bi label={{ py: "“Mā” shì māma, “mà” shì mà rén", en: "“Mā” means mother. “Mà” means to scold." }} reportable={false} />
      </section>

      <section className="card form-stack">
        <h2><Bi label={{ py: "Liànxí de bànfǎ", en: "Practice tips" }} reportable={false} /></h2>
        <ul className="form-tips">
          <li><Bi label={{ py: "Xiān tīng, zài shuō", en: "Listen first, then speak." }} reportable={false} /></li>
          <li><Bi label={{ py: "Yí cì shuō yí gè duǎnyǔ", en: "Say one phrase at a time." }} reportable={false} /></li>
          <li><Bi label={{ py: "Yánsè bāng nǐ jìzhù shēngdiào", en: "The colours help you remember the tones." }} reportable={false} /></li>
        </ul>
      </section>

      <section className="space-y-4 rounded-lg bg-white p-5 shadow-sm">
        <h2 className="text-page font-semibold"><Bi label={{ py: "Biāozhì de yìsi", en: "What the badges mean" }} reportable={false} /></h2>
        <BadgeKey />
      </section>

      <div className="pt-2">
        <Link href="/signup" className="block min-h-12 rounded-lg bg-teal-600 py-3 text-center text-section text-white">
          <Bi label={{ py: "Kāishǐ xuéxí", en: "Start learning" }} />
        </Link>
      </div>
    </main>
  );
}
