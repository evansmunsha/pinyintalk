import { AgeLockButtons } from "@/components/AgeLockButtons";
import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
import { requireAdmin } from "@/lib/admin-log";
import { daysLeft, lockedPeople } from "@/lib/age-lock";
import { WHY_FOR_ADMIN } from "@/lib/age-lock-words";
import { UNDER_AGE_DAYS } from "@/lib/config";
import { fullDateLabel } from "@/lib/dates";
import { NOT_READY } from "@/lib/new-tables";
import "../admin.css";

// Accounts that are locked because the person is under 18, with the days left and what they wrote to the admin.
// Emails, messages and other private details are never shown here.
export default async function AgeLocksPage() {
  await requireAdmin();
  const people = await lockedPeople();
  const jobReady = Boolean(process.env.CRON_SECRET?.trim());

  return (
    <section className="stack-page" aria-labelledby="age-locks-title">
      <PageHeader id="age-locks-title" back="/admin" title={{ py: "Suǒ shàng de zhànghào, bù mǎn shíbā suì", en: "Locked, under 18" }} help={{ py: `${UNDER_AGE_DAYS} tiān hòu zìdòng shānchú`, en: `Each account is removed by itself after ${UNDER_AGE_DAYS} days. An account with an open question is kept until you answer.` }} />
      {!jobReady && <p className="app-banner"><Bi label={{ py: "Hái méiyǒu CRON_SECRET, suǒyǐ bú huì zìdòng shānchú", en: "CRON_SECRET is not set, so nothing is removed by itself yet. See Setup check." }} reportable={false} /></p>}
      {people === null && <p className="card">{NOT_READY}</p>}
      {people?.length === 0 && <div className="card"><Bi label={{ py: "Méiyǒu suǒ shàng de zhànghào", en: "No account is locked." }} reportable={false} /></div>}
      {people?.map((person) => {
        const waiting = Boolean(person.appeal && !person.appeal.answeredAt);
        const left = daysLeft(person.since);
        return (
          <article key={person.id} className="card form-stack">
            <h2>{person.name}</h2>
            <Bi label={{ py: `Suǒ shàng: ${fullDateLabel(person.since).py}`, en: `Locked: ${fullDateLabel(person.since).en}` }} reportable={false} />
            <Bi label={waiting ? { py: "Děng nǐ huídá, bú huì shānchú", en: "Kept until you answer." } : { py: `Hái yǒu ${left} tiān`, en: left === 1 ? "1 day left" : `${left} days left` }} reportable={false} />
            <Bi label={WHY_FOR_ADMIN[person.reason]} reportable={false} />
            {person.appeal && (
              <div className="app-quote form-stack">
                <Bi label={waiting ? { py: "“Zhè shì cuòwù”", en: `“This is a mistake”, sent ${fullDateLabel(person.appeal.createdAt).en}` } : { py: "Nǐ yǐjīng huídá le", en: "You answered: the lock stays." }} reportable={false} />
                {person.appeal.about && <div><Help label={{ py: "Zài nǎlǐ xiě de, shénme yìsi", en: "Where they wrote it, and what they meant" }} /><p className="age-lock-words">{person.appeal.about}</p></div>}
                <div><Help label={{ py: "Guānyú zìjǐ", en: "About themselves" }} /><p className="age-lock-words">{person.appeal.text}</p></div>
              </div>
            )}
            <AgeLockButtons userId={person.id} name={person.name} waiting={waiting} />
          </article>
        );
      })}
    </section>
  );
}
