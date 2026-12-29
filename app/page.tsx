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
              <p className="intro">Pinyin Talk helps you learn Mandarin with pinyin, tones, and spoken practice that feels like having a patient partner nearby.</p>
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
                  <span className="muted">Example</span>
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
              <p className="muted caption">An example of a chat with Mei.</p>
            </div>
          </section>
          <section className="landing-section">
            <h2>Learn Mandarin by voice</h2>
            <div className="features">
              <article className="card">
                <AudioLines aria-hidden="true" />
                <h3>Speak Chinese naturally</h3>
                <p>Hear every phrase aloud, listen again, and practise the sounds that matter most: pinyin, tone accuracy, and everyday Mandarin.</p>
              </article>
              <article className="card">
                <Bookmark aria-hidden="true" />
                <h3>Keep the phrases you already know</h3>
                <p>Add the words you know, review them on a schedule, and let Mei bring them back when you need them most so you do not forget them.</p>
              </article>
              <article className="card">
                <ChartNoAxesColumnIncreasing aria-hidden="true" />
                <h3>Follow the tones</h3>
                <p>Use the tone colours, see each syllable clearly, and practise the four Mandarin tones as part of your daily speaking routine.</p>
              </article>
            </div>
          </section>
          <section className="landing-section story">
            <h2>Our story</h2>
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
          <p className="muted">Learn Mandarin, one conversation at a time.</p>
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
