import type { Metadata } from "next";
import { AppLogo } from "@/components/AppLogo";
import Link from "next/link";
import { AudioLines, Bookmark, ChartNoAxesColumnIncreasing } from "lucide-react";
import { ContactEmail } from "@/components/ContactEmail";
import { FounderPhoto } from "@/components/FounderPhoto";
import { LandingVideo } from "@/components/LandingVideo";
import { KindWords } from "@/components/KindWords";
import { Pair } from "@/components/pair";
import { StoryLines } from "@/components/StoryLines";
import { getSiteUrl, SHARE_IMAGE } from "@/lib/site";
import { FIRST_PAGE_STORY } from "@/lib/about-story";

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
  // Tells search engines in their own language: the site, who makes it, and the app. Only fixed words, never words of a person.
  const site = { "@type": "WebSite", "@id": `${siteUrl}/#website`, name: "Pinyin Talk", url: siteUrl, inLanguage: "en", publisher: { "@id": `${siteUrl}/#organization` } };
  const maker = { "@type": "Organization", "@id": `${siteUrl}/#organization`, name: "Pinyin Talk", url: siteUrl, logo: `${siteUrl}/icons/icon-512.png` };
  const app = {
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
  const structuredData = { "@context": "https://schema.org", "@graph": [site, maker, app] };

  return (
    <div className="landing">
      <div className="landing-wrap">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
        <header className="landing-nav">
          <AppLogo />
          <div className="actions">
            <Link className="nav-signin" href="/signin"><Pair py="Wǒ yǒu zhànghào le" en="I already have an account" /></Link>
            <Link className="button primary" href="/signup"><Pair py="Kāishǐ ba" en="Get started" reportable={false} /></Link>
          </div>
        </header>
        <main>
          <section className="hero">
            <div>
              <div className="hello"><Pair py="nǐ hǎo" en="hello" /></div>
              <h1>Learn Mandarin<br />by voice</h1>
              <div className="intro"><Pair py="Yòng pīnyīn hé shēngdiào liànxí shuō Zhōngwén" en="Practise speaking Mandarin with pinyin and tones, with a patient partner." /></div>
              <div className="actions">
                <Link className="button primary" href="/signup"><Pair py="Kāishǐ ba" en="Get started" reportable={false} /></Link>
                <Link className="button" href="/signin"><Pair py="Wǒ yǒu zhànghào le" en="I already have an account" reportable={false} /></Link>
              </div>
              <LandingVideo />
              <Link className="tone-link" href="/tone-guide"><Pair py="Shēngdiào zhǐnán" en="Tone guide" /></Link>
            </div>
            <div>
              <div className="preview card">
                <div className="preview-head">
                  <Pair py="Hé Mei liáotiān" en="Talk with Mei" />
                  <span className="muted"><Pair py="Lìzi" en="Example" /></span>
                </div>
                <div className="actions preview-modes">
                  <span className="button primary"><Pair py="Shuōhuà" en="Talk" reportable={false} /></span>
                  <span className="button"><Pair py="Dǎzì" en="Type" reportable={false} /></span>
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
              {FIRST_PAGE_STORY.map((lines) => <StoryLines key={lines[0].en} lines={lines} />)}
            </div>
          </section>
          <KindWords sectionClass="landing-section" cardClass="card" />
          <section className="card closing">
            <div className="stack">
              <Pair py="Bǎ nǐ huì de Zhōngwén jìláo" en="Keep the Mandarin you know" />
              <Pair py="Tīng yī tīng, shuō yī shuō, hé Mei liáotiān" en="Hear it, say it, chat with Mei" />
            </div>
            <Link className="button primary" href="/signup"><Pair py="Kāishǐ ba" en="Get started" reportable={false} /></Link>
          </section>
        </main>
        <footer className="landing-footer">
          <AppLogo />
          <div className="muted"><Pair py="Yí cì yí cì, mànmàn xué Zhōngwén" en="Learn Mandarin, one conversation at a time." /></div>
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
