import Link from "next/link";
import { Bi } from "@/components/Bi";
import { T } from "@/lib/ui-text";

// Learn hub: lessons, listening drills, review and your own phrases.
export default function LearnPage() {
  const cards = [
    { href: "/learn/lessons", title: T.lessons, help: T.lessonsHelp },
    {
      href: "/learn/drills",
      title: T.drills,
      help: { py: "Tīng yì duàn huà, huídá wèntí", en: T.drillsHelp.en },
    },
    { href: "/review", title: T.review, help: T.reviewHelp },
    { href: "/phrases", title: T.myPhrases, help: T.phrasesHelp },
    { href: "/learn/story", title: { py: "Wǒ de gùshi", en: "My Story" }, help: { py: "Tīng nǐ de duǎnyǔ biànchéng gùshi", en: "Hear your phrases become a story" } },
  ];
  return (
    <section className="pt-learn-page" aria-labelledby="learn-title">
      <div className="pt-learn-title-row">
        <h1 id="learn-title"><Bi label={T.learn} align="start" /></h1>
      </div>
      <div className="pt-learn-grid">
        {cards.map((card) => (
          <Link key={card.href} href={card.href} className="pt-learn-card">
            <Bi label={card.title} align="start" />
            <Bi label={card.help} align="start" />
            <span className="pt-learn-arrow" aria-hidden="true">→</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
