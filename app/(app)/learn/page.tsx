import { BookOpen, Bookmark, Headphones, RotateCcw, ScrollText } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { RowCard, RowCards } from "@/components/RowCard";
import { T } from "@/lib/ui-text";

// Learn hub: lessons, listening drills, review and your own phrases.
export default function LearnPage() {
  const cards = [
    { href: "/learn/lessons", icon: BookOpen, title: T.lessons, help: T.lessonsHelp },
    {
      href: "/learn/drills", icon: Headphones,
      title: T.drills,
      help: { py: "Tīng yì duàn huà, huídá wèntí", en: T.drillsHelp.en },
    },
    { href: "/review", icon: RotateCcw, title: T.review, help: T.reviewHelp },
    { href: "/phrases", icon: Bookmark, title: T.myPhrases, help: T.phrasesHelp },
    { href: "/learn/story", icon: ScrollText, title: { py: "Wǒ de gùshi", en: "My Story" }, help: { py: "Tīng nǐ de duǎnyǔ biànchéng gùshi", en: "Hear your phrases become a story" } },
  ];
  return (
    <section className="stack-page">
      <PageHeader title={T.learn} help={{ py: "Xuǎn yí gè liànxí", en: "Choose what you want to practise." }} />
      <RowCards label="Learn">
        {cards.map((card) => <RowCard key={card.href} {...card} />)}
      </RowCards>
    </section>
  );
}
