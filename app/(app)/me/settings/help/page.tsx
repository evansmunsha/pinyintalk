import { BookOpen, Cookie, FileText, Info, Music, Shield } from "lucide-react";
import { Bi } from "@/components/Bi";
import { BadgeKey } from "@/components/CommunityRoleBadge";
import { FeedbackButton } from "@/components/FeedbackButton";
import { Help } from "@/components/Help";
import { SettingsHeader } from "@/components/PageHeader";
import { RowCard, RowCards } from "@/components/RowCard";
import { HELP, T } from "@/lib/ui-text";

const LINKS = [
  { href: "/about", icon: Info, label: { py: "Guānyú wǒmen", en: "About" } },
  { href: "/tone-guide", icon: Music, label: { py: "Shēngdiào zhǐnán", en: "Tone guide" } },
  { href: "/legal/community-rules", icon: BookOpen, label: T.communityRules },
  { href: "/legal/privacy", icon: Shield, label: T.privacyPolicy },
  { href: "/legal/terms", icon: FileText, label: T.terms },
  { href: "/legal/cookies", icon: Cookie, label: T.cookieNotice },
];

// Settings, Feedback and help: write to the admin, the badge key, and pages about the app.
export default function HelpSettingsPage() {
  return (
    <section className="stack-page">
      <SettingsHeader title={{ py: "Fǎnkuì hé bāngzhù", en: "Feedback and help" }} help={HELP.settingsHelp} />
      <section className="card form-stack">
        <h2><Bi label={{ py: "Xiě gěi wǒmen", en: "Write to us" }} /></h2>
        <Help label={{ py: "Shuōshuo wèntí, xiǎngfǎ huò xǐhuan de dìfang", en: "Tell us a problem, an idea or a kind word." }} />
        <FeedbackButton withWords />
      </section>
      <section className="card form-stack">
        <h2><Bi label={{ py: "Biāozhì de yìsi", en: "What the badges mean" }} /></h2>
        <BadgeKey />
      </section>
      <RowCards label="About the app">
        {LINKS.map((link) => <RowCard key={link.href} href={link.href} icon={link.icon} title={link.label} />)}
      </RowCards>
    </section>
  );
}
