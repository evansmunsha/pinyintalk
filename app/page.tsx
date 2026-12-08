import type { Metadata } from "next";
import Link from "next/link";
import { AudioLines, Bookmark, ChartNoAxesColumnIncreasing } from "lucide-react";
import { Pair } from "@/components/pair";
import { getSiteUrl } from "@/lib/site";
import styles from "./landing.module.css";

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
  },
  twitter: {
    card: "summary_large_image",
    title: "Pinyin Talk",
    description: "Learn Mandarin by voice with pinyin, tones, and a patient AI partner.",
  },
};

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
    <div className={styles.landing}>
      <div className={styles.landingWrap}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
        <header className={styles.landingNav}>
          <Link className={styles.brand} href="/">Pinyin<span>Talk</span></Link>
          <div className={styles.actions}>
            <Link className={styles.navSignin} href="/signin"><Pair py="Wǒ yǒu zhàng hào le" en="I already have an account" /></Link>
            <Link className={`${styles.button} ${styles.primary}`} href="/signup"><Pair py="Kāi shǐ ba" en="Get started" /></Link>
          </div>
        </header>
        <main>
          <section className={styles.hero}>
            <div>
              <div className={styles.hello}><Pair py="nǐ hǎo" en="hello" /></div>
              <h1>Learn Mandarin<br />by voice</h1>
              <p className={styles.intro}>Pinyin Talk helps you learn Mandarin with pinyin, tones, and spoken practice that feels like having a patient partner nearby.</p>
              <div className={styles.actions}>
                <Link className={`${styles.button} ${styles.primary}`} href="/signup"><Pair py="Kāi shǐ ba" en="Get started" /></Link>
                <Link className={styles.button} href="/signin"><Pair py="Wǒ yǒu zhàng hào le" en="I already have an account" /></Link>
              </div>
              <Link className={styles.toneLink} href="/tone-guide"><Pair py="Shēng diào zhǐ nán" en="Tone guide" /></Link>
            </div>
            <div>
              <div className={`${styles.preview} ${styles.card}`}>
                <div className={styles.previewHead}>
                  <Pair py="Hé Mei liáo tiān" en="Talk with Mei" />
                  <span className={styles.muted}>Example</span>
                </div>
                <div className={`${styles.actions} ${styles.previewModes}`}>
                  <span className={`${styles.button} ${styles.primary}`}><Pair py="Shuō huà" en="Talk" /></span>
                  <span className={styles.button}><Pair py="Dǎ zì" en="Type" /></span>
                </div>
                <div className={styles.stack}>
                  <div className={styles.bubble}><Pair py="nǐ hǎo" en="hello" /></div>
                  <div className={`${styles.bubble} ${styles.right}`}><Pair py="Bǎ nǐ huì de Zhōng wén jì láo" en="Keep the Mandarin you know" /></div>
                </div>
              </div>
              <p className={`${styles.muted} ${styles.caption}`}>A visual example using words from the landing page.</p>
            </div>
          </section>
          <section className={styles.landingSection}>
            <h2>Learn Mandarin by voice</h2>
            <div className={styles.features}>
              <article className={styles.card}>
                <AudioLines className={styles.featureIcon} aria-hidden="true" />
                <h3>Speak Chinese naturally</h3>
                <p>Hear every phrase aloud, listen again, and practise the sounds that matter most: pinyin, tone accuracy, and everyday Mandarin.</p>
              </article>
              <article className={styles.card}>
                <Bookmark className={styles.featureIcon} aria-hidden="true" />
                <h3>Keep the phrases you already know</h3>
                <p>Add the words you know, review them on a schedule, and let Mei bring them back when you need them most so you do not forget them.</p>
              </article>
              <article className={styles.card}>
                <ChartNoAxesColumnIncreasing className={styles.featureIcon} aria-hidden="true" />
                <h3>Follow the tones</h3>
                <p>Use the tone colours, see each syllable clearly, and practise the four Mandarin tones as part of your daily speaking routine.</p>
              </article>
            </div>
          </section>
          <section className={`${styles.landingSection} ${styles.story}`}>
            <h2>Our story</h2>
            <div>
              <p>Pinyin Talk began as a tool for one person learning Mandarin on his own. I wanted a place to keep the Chinese I already knew, hear it spoken back to me, and remember it before it slipped away.</p>
              <p>I made it for myself, and I kept it simple: listen, speak, review, and come back often. nǐ hǎo is not just a greeting here, it is part of the everyday rhythm of learning.</p>
              <p>It is not built to compete with big apps. It is a quiet partner for people who study alone and want a patient place to practise, remember, and keep going.</p>
            </div>
          </section>
          <section className={`${styles.card} ${styles.closing}`}>
            <div className={styles.stack}>
              <Pair py="Bǎ nǐ huì de Zhōng wén jì láo" en="Keep the Mandarin you know" />
              <Pair py="Tīng yī tīng, shuō yī shuō, hé Mei liáo tiān" en="Hear it, say it, chat with Mei" />
            </div>
            <Link className={`${styles.button} ${styles.primary}`} href="/signup"><Pair py="Kāi shǐ ba" en="Get started" /></Link>
          </section>
        </main>
        <footer className={styles.landingFooter}>
          <Link className={styles.brand} href="/">Pinyin<span>Talk</span></Link>
          <p className={styles.muted}>Learn Mandarin, one conversation at a time.</p>
          <nav className={styles.footerLinks} aria-label="Information">
            <Link href="/tone-guide"><Pair py="Shēng diào zhǐ nán" en="Tone guide" /></Link>
            <Link href="/about"><Pair py="Guānyú wǒmen" en="About" /></Link>
            <Link href="/legal/privacy"><Pair py="Yǐn sī zhèngcè" en="Privacy policy" /></Link>
            <Link href="/legal/terms"><Pair py="Fúwù tiáokuǎn" en="Terms of use" /></Link>
            <Link href="/legal/community-rules"><Pair py="Shèqū guīzé" en="Community rules" /></Link>
            <Link href="/legal/cookies"><Pair py="Qiǎokè biànzhǐ" en="Cookie notice" /></Link>
          </nav>
        </footer>
      </div>
    </div>
  );
}
