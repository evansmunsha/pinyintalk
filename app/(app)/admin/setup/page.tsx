import { CircleAlert, CircleCheck, CircleMinus, CircleX } from "lucide-react";
import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
import { requireAdmin } from "@/lib/admin-log";
import { missingInDatabase, settingsCheck, type SetupItem } from "@/lib/setup-check";
import { plansOn, plusOn } from "@/lib/subscriptions";
import "../admin.css";

const STATE = {
  ok: { icon: CircleCheck, color: "var(--green)", label: { py: "Shèzhì hǎo le", en: "Set" } },
  missing: { icon: CircleX, color: "var(--red)", label: { py: "Hái méiyǒu", en: "Missing" } },
  empty: { icon: CircleMinus, color: "var(--muted)", label: { py: "Kòng de yě kěyǐ", en: "Empty, and that is fine" } },
  wrong: { icon: CircleAlert, color: "var(--red)", label: { py: "Qǐng jiǎnchá", en: "Please check. Write https://www.pinyintalk.com, with www and no slash at the end" } },
} as const;

// One setting: its name, set or missing, and what it is for. The value is never shown.
function Row({ item }: { item: SetupItem }) {
  const state = STATE[item.state];
  return (
    <li className="card form-stack">
      <strong className="break-all">{item.name}</strong>
      <span className="flex items-start gap-2" style={{ color: state.color }}><state.icon size={20} aria-hidden="true" className="shrink-0" /><Bi label={state.label} reportable={false} /></span>
      <Help label={item.about} />
    </li>
  );
}

// Setup check: which settings and stores are there, and whether the database push was done. Only for the admin.
export default async function SetupPage() {
  await requireAdmin();
  const settings = settingsCheck(await plansOn(), await plusOn());
  const missing = await missingInDatabase();
  const parts = [
    { key: "must", title: { py: "Bìxū yǒu", en: "Must have" }, items: settings.filter((item) => item.must) },
    { key: "extra", title: { py: "Kě xuǎn", en: "Optional" }, items: settings.filter((item) => !item.must) },
  ];
  return (
    <section className="stack-page">
      <PageHeader back="/admin" title={{ py: "Jiǎnchá shèzhì", en: "Setup check" }} help={{ py: "Kàn shénme yǐjīng zhǔnbèi hǎo le", en: "What is ready and what is missing. Values are never shown." }} />

      <h2><Bi label={{ py: "Shùjùkù", en: "Database" }} reportable={false} /></h2>
      <div className="card form-stack">
        {missing === null ? <Bi label={{ py: "Shùjùkù méiyǒu huídá", en: "The database did not answer. Please try again." }} reportable={false} />
          : missing.length === 0 ? <Bi label={{ py: "Shùjùkù zhǔnbèi hǎo le", en: "The database has all new tables." }} reportable={false} />
          : (
            <>
              <Bi label={{ py: "Xūyào gēngxīn shùjùkù", en: "Database push needed" }} reportable={false} />
              <Help label={{ py: "Zài diànnǎo shàng yùnxíng zhège mìnglìng", en: "Run this on your computer, in the project folder:" }} />
              <code className="app-quote">pnpm prisma db push</code>
              <Help label={{ py: "Hái quē zhèxiē", en: `Still missing: ${missing.join(", ")}` }} />
            </>
          )}
      </div>

      {/* Only a note. The app cannot see if this is switched on. */}
      <h2><Bi label={{ py: "Fǎngwèn tǒngjì", en: "Visits" }} reportable={false} /></h2>
      <div className="card"><Bi label={{ py: "Zài Vercel dǎkāi Analytics, diǎn Enable", en: "A note, not a setting: to count visits, open your project in Vercel, tap Analytics, then Enable. The free plan has a monthly limit." }} align="start" reportable={false} /></div>

      {parts.map((part) => (
        <div key={part.key} className="form-stack">
          <h2><Bi label={part.title} reportable={false} /></h2>
          <ul className="form-stack">{part.items.map((item) => <Row key={item.name} item={item} />)}</ul>
        </div>
      ))}
      <Help label={{ py: "Gǎi le shèzhì yǐhòu, qǐng zài Vercel chóngxīn bùshǔ", en: "After you change a setting in Vercel, redeploy. Then look here again." }} />
    </section>
  );
}
