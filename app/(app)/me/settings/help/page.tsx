import { Music } from "lucide-react";
import { Bi } from "@/components/Bi";
import { BadgeKey } from "@/components/CommunityRoleBadge";
import { FeedbackButton } from "@/components/FeedbackButton";
import { Help } from "@/components/Help";
import { MyKindWords } from "@/components/MyKindWords";
import { SettingsHeader } from "@/components/PageHeader";
import { RowCard } from "@/components/RowCard";
import { WatchCard } from "@/components/WelcomeVideo";
import { placeVideo } from "@/lib/welcome-videos";
import { myKindWords } from "@/lib/kind-words";
import { requireUserId } from "@/lib/session";
import { HELP } from "@/lib/ui-text";

// Settings, Feedback and help: write to the admin, your kind words, the badge key and the tone guide.
// About, Terms, Privacy, Community rules and Cookies are only at the bottom of the first page of the site.
export default async function HelpSettingsPage() {
  const userId = await requireUserId();
  const [words, video] = await Promise.all([myKindWords(userId), placeVideo(userId, "flag")]);
  return (
    <section className="stack-page">
      <SettingsHeader title={{ py: "Fǎnkuì hé bāngzhù", en: "Feedback and help" }} help={HELP.settingsHelp} />
      {video && <WatchCard video={video} />}
      <section className="card form-stack">
        <h2><Bi label={{ py: "Xiě gěi wǒmen", en: "Write to us" }} /></h2>
        <Help label={{ py: "Shuōshuo wèntí, xiǎngfǎ huò xǐhuan de dìfang", en: "Tell us a problem, an idea or a kind word." }} />
        <FeedbackButton withWords />
      </section>
      <MyKindWords words={words} />
      <section className="card form-stack">
        <h2><Bi label={{ py: "Biāozhì de yìsi", en: "What the badges mean" }} /></h2>
        <BadgeKey />
      </section>
      <RowCard href="/tone-guide" icon={Music} title={{ py: "Shēngdiào zhǐnán", en: "Tone guide" }} help={{ py: "Sì gè shēngdiào zěnme shuō", en: "How to say the four tones." }} />
    </section>
  );
}
