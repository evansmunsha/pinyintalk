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
      <PageHeader back="/" title={{ py: "Shēngdiào zhǐnán", en: "Mandarin tones guide" }} help={{ py: "Shēngdiào bù tóng, yìsi yě bù tóng", en: "A different tone gives a different meaning." }} />

      <section className="card form-stack">
        <h2><Bi label={{ py: "Sì gè shēngdiào", en: "The four tones" }} /></h2>
        <ul className="form-stack">
          <li><p><Pinyin text="mā" /></p><Bi label={{ py: "Dì yī shēng: gāo, píng", en: "First tone: high and flat." }} /></li>
          <li><p><Pinyin text="má" /></p><Bi label={{ py: "Dì èr shēng: wǎng shàng", en: "Second tone: it goes up." }} /></li>
          <li><p><Pinyin text="mǎ" /></p><Bi label={{ py: "Dì sān shēng: xiān xià, zài shàng", en: "Third tone: it goes down, then up." }} /></li>
          <li><p><Pinyin text="mà" /></p><Bi label={{ py: "Dì sì shēng: hěn kuài wǎng xià", en: "Fourth tone: it falls fast." }} /></li>
        </ul>
      </section>

      <section className="card form-stack">
        <h2><Bi label={{ py: "Pīnyīn wèishénme zhòngyào", en: "Why pinyin matters" }} /></h2>
        <Bi label={{ py: "Pīnyīn gàosu nǐ zěnme shuō", en: "Pinyin shows the sound and the tone of every word." }} />
        <Bi label={{ py: "“Mā” shì māma, “mà” shì mà rén", en: "“Mā” means mother. “Mà” means to scold." }} />
      </section>

      <section className="card form-stack">
        <h2><Bi label={{ py: "Liànxí de bànfǎ", en: "Practice tips" }} /></h2>
        <ul className="form-tips">
          <li><Bi label={{ py: "Xiān tīng, zài shuō", en: "Listen first, then speak." }} /></li>
          <li><Bi label={{ py: "Yí cì shuō yí gè duǎnyǔ", en: "Say one phrase at a time." }} /></li>
          <li><Bi label={{ py: "Yánsè bāng nǐ jìzhù shēngdiào", en: "The colours help you remember the tones." }} /></li>
        </ul>
      </section>

      <section className="space-y-4 rounded-lg bg-white p-5 shadow-sm">
        <h2 className="text-page font-semibold"><Bi label={{ py: "Biāozhì de yìsi", en: "What the badges mean" }} /></h2>
        <BadgeKey />
      </section>

      <div className="pt-2">
        <Link href="/signup" className="button primary w-full">
          <Bi label={{ py: "Kāishǐ xuéxí", en: "Start learning" }} reportable={false} />
        </Link>
      </div>
    </main>
  );
}
