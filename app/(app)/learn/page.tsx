import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Bi } from "@/components/Bi";
import { ReportMistake } from "@/components/ReportMistake";
import { T } from "@/lib/ui-text";

// Learn hub: lessons, listening drills, review and your own phrases.
export default function LearnPage() {
  const cards = [
    { href: "/learn/lessons", title: T.lessons, help: T.lessonsHelp },
    { href: "/learn/drills", title: T.drills, help: T.drillsHelp },
    { href: "/review", title: T.review, help: T.reviewHelp },
    { href: "/phrases", title: T.myPhrases, help: T.phrasesHelp },
  ];
  return (
    <div className="pt-learn-page">
      <div className="pt-learn-title-row">
        <h1 id="learn-title"><Bi label={T.learn} align="start" reportable={false} /></h1>
        <ReportMistake exactText={`${T.learn.py}\n${T.learn.en}`} compact />
      </div>
      <div className="pt-learn-grid">
        {cards.map((card) => (
          <Link key={card.href} href={card.href} className="pt-learn-card">
            <Bi label={card.title} align="start" reportable={false} />
            <Bi label={card.help} align="start" reportable={false} />
            <ArrowRight className="pt-learn-arrow" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </div>
  );
}
