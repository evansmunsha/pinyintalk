import Link from "next/link";
import { BackToSettings } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { BadgeKey } from "@/components/CommunityRoleBadge";
import { FeedbackButton } from "@/components/FeedbackButton";
import { T } from "@/lib/ui-text";

const LINKS = [
  { href: "/about", label: { py: "Guānyú wǒmen", en: "About" } },
  { href: "/tone-guide", label: { py: "Shēngdiào zhǐnán", en: "Tone guide" } },
  { href: "/legal/community-rules", label: T.communityRules },
  { href: "/legal/privacy", label: T.privacyPolicy },
  { href: "/legal/terms", label: T.terms },
  { href: "/legal/cookies", label: T.cookieNotice },
];

// Settings, Feedback and help: write to the admin, the badge key, and pages about the app.
export default function HelpSettingsPage() {
  return (
    <section className="stack-page">
      <BackToSettings />
      <h1><Bi label={{ py: "Fǎnkuì hé bāngzhù", en: "Feedback and help" }} /></h1>
      <section className="card form-stack">
        <h2><Bi label={{ py: "Xiě gěi wǒmen", en: "Write to us" }} /></h2>
        <p className="form-help">Tell us about a problem, an idea, or something you like.</p>
        <FeedbackButton withWords />
      </section>
      <section className="card form-stack">
        <h2><Bi label={{ py: "Biāozhì de yìsi", en: "What the badges mean" }} /></h2>
        <BadgeKey />
      </section>
      <nav className="card form-stack" aria-label="About the app">
        {LINKS.map((link) => <Link key={link.href} href={link.href} className="button"><Bi label={link.label} reportable={false} /></Link>)}
      </nav>
    </section>
  );
}
