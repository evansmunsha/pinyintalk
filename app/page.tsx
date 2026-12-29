import type { Metadata } from "next";
import { AppLogo } from "@/components/AppLogo";
import Link from "next/link";
import { AudioLines, Bookmark, ChartNoAxesColumnIncreasing } from "lucide-react";
import { ContactEmail } from "@/components/ContactEmail";
import { FounderPhoto } from "@/components/FounderPhoto";
import { KindWords } from "@/components/KindWords";
import { Pair } from "@/components/pair";
import { getSiteUrl, SHARE_IMAGE } from "@/lib/site";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: "Learn Mandarin by voice with pinyin, tones, and Mei",
  description: "Pinyin Talk helps you learn Mandarin by speaking, reviewing phrases, hearing pinyin and tones, and practising with a friendly AI partner.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Pinyin Talk",
    description: "Learn Mandarin by voice with pinyin, tones, and a patient AI partner.",
    url: siteUrl,
    siteName: "Pinyin Talk",
    type: "website",
    images: [SHARE_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pinyin Talk",
    description: "Learn Mandarin by voice with pinyin, tones, and a patient AI partner.",
    images: [SHARE_IMAGE],
  },
};

// The first page visitors see before they sign in.
export default function WelcomePage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Pinyin Talk",
    applicationCategory: "EducationApplication",
    operatingSystem: "Any",
    description: "Learn Mandarin by voice with pinyin, tones, and a patient AI partner.",
    audience: {
      "@type": "Audience",
      audienceType: "Language learners",
    },
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    url: siteUrl,
  };

  return (
    <div className="landing">
      <div className="landing-wrap">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
        <header className="landing-nav">
          <AppLogo />
          <div className="actions">
            <Link className="nav-signin" href="/signin"><Pair py="Wǒ yǒu zhànghào le" en="I already have an account" /></Link>
            <Link className="button primary" href="/signup"><Pair py="Kāishǐ ba" en="Get started" /></Link>
          </div>
        </header>
        <main>
          <section className="hero">
            <div>
              <div className="hello"><Pair py="nǐ hǎo" en="hello" /></div>
              <h1>Learn Mandarin<br />by voice</h1>
              <div className="intro"><Pair py="Yòng pīnyīn hé shēngdiào liànxí shuō Zhōngwén" en="Practise speaking Mandarin with pinyin and tones, with a patient partner." /></div>
              <div className="actions">
                <Link className="button primary" href="/signup"><Pair py="Kāishǐ ba" en="Get started" /></Link>
                <Link className="button" href="/signin"><Pair py="Wǒ yǒu zhànghào le" en="I already have an account" /></Link>
              </div>
              <Link className="tone-link" href="/tone-guide"><Pair py="Shēngdiào zhǐnán" en="Tone guide" /></Link>
            </div>
            <div>
              <div className="preview card">
                <div className="preview-head">
                  <Pair py="Hé Mei liáotiān" en="Talk with Mei" />
                  <span className="muted"><Pair py="Lìzi" en="Example" /></span>
                </div>
                <div className="actions preview-modes">
                  <span className="button primary"><Pair py="Shuōhuà" en="Talk" /></span>
                  <span className="button"><Pair py="Dǎzì" en="Type" /></span>
                </div>
                <div className="stack">
                  <div className="bubble"><Pair py="nǐ hǎo" en="hello" /></div>
                  <div className="bubble right"><Pair py="Bǎ nǐ huì de Zhōngwén jìláo" en="Keep the Mandarin you know" /></div>
                </div>
              </div>
              <div className="muted caption"><Pair py="Hé Mei liáotiān de lìzi" en="An example of a chat with Mei." /></div>
            </div>
          </section>
          <section className="landing-section">
            <h2><Pair py="Yòng shēngyīn xué Zhōngwén" en="Learn Mandarin by voice" /></h2>
            <div className="features">
              <article className="card">
                <AudioLines aria-hidden="true" />
                <h3><Pair py="Zìrán de shuō Zhōngwén" en="Speak Chinese naturally" /></h3>
                <Pair py="Tīng měi gè duǎnyǔ, zài gēnzhe shuō" en="Hear every phrase aloud, then say it yourself." />
              </article>
              <article className="card">
                <Bookmark aria-hidden="true" />
                <h3><Pair py="Jìzhù nǐ huì de duǎnyǔ" en="Keep the phrases you already know" /></h3>
                <Pair py="Bǎocún duǎnyǔ, àn shíjiān fùxí, bú huì wàngjì" en="Save your phrases and review them on time, so you do not forget them." />
              </article>
              <article className="card">
                <ChartNoAxesColumnIncreasing aria-hidden="true" />
                <h3><Pair py="Kàn qīngchǔ shēngdiào" en="Follow the tones" /></h3>
                <Pair py="Měi gè shēngdiào yǒu zìjǐ de yánsè" en="Every tone has its own colour. Practise the four tones each day." />
              </article>
            </div>
          </section>
          <section className="landing-section story">
            <h2><Pair py="Wǒmen de gùshi" en="Our story" /></h2>
            <div>
              <FounderPhoto />
              <p>Pinyin Talk began as a tool for one person learning Mandarin on his own. I wanted a place to keep the Chinese I already knew, hear it spoken back to me, and remember it before it slipped away.</p>
              <p>I made it for myself, and I kept it simple: listen, speak, review, and come back often. nǐ hǎo is not just a greeting here, it is part of the everyday rhythm of learning.</p>
              <p>It is not built to compete with big apps. It is a quiet partner for people who study alone and want a patient place to practise, remember, and keep going.</p>
            </div>
          </section>
          <KindWords sectionClass="landing-section" cardClass="card" />
          <section className="card closing">
            <div className="stack">
              <Pair py="Bǎ nǐ huì de Zhōngwén jìláo" en="Keep the Mandarin you know" />
              <Pair py="Tīng yī tīng, shuō yī shuō, hé Mei liáotiān" en="Hear it, say it, chat with Mei" />
            </div>
            <Link className="button primary" href="/signup"><Pair py="Kāishǐ ba" en="Get started" /></Link>
          </section>
        </main>
        <footer className="landing-footer">
          <AppLogo />
          <div className="muted"><Pair py="Yì cì yì cì, mànmàn xué Zhōngwén" en="Learn Mandarin, one conversation at a time." /></div>
          <p><ContactEmail /></p>
          <nav className="landing-footer-links" aria-label="Information">
            <Link href="/tone-guide"><Pair py="Shēngdiào zhǐnán" en="Tone guide" /></Link>
            <Link href="/about"><Pair py="Guānyú wǒmen" en="About" /></Link>
            <Link href="/legal/privacy"><Pair py="Yǐnsī zhèngcè" en="Privacy policy" /></Link>
            <Link href="/legal/terms"><Pair py="Fúwù tiáokuǎn" en="Terms of use" /></Link>
            <Link href="/legal/community-rules"><Pair py="Shèqū guīzé" en="Community rules" /></Link>
            <Link href="/legal/cookies"><Pair py="Qiǎokè shēngmíng" en="Cookie notice" /></Link>
          </nav>
        </footer>
      </div>
    </div>
  );
}
