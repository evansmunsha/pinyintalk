import { Bi } from "@/components/Bi";
import { PageHeader } from "@/components/PageHeader";
import { requireAdmin } from "@/lib/admin-log";
import { CONTACT_EMAIL } from "@/lib/contact";
import { EMAILS, emailHtml, followEmailWords, type EmailKind, type EmailWords } from "@/lib/email-layout";
import { getSiteUrl } from "@/lib/site";

const NAMES: Record<EmailKind, { py: string; en: string }> = {
  reset: { py: "Wàngjì mìmǎ", en: "Forgot password" },
  verify: { py: "Quèrèn yóuxiāng", en: "Confirm your email" },
  change: { py: "Huàn yóuxiāng", en: "Change your email" },
};

const FOLLOW = { py: "Yǒu rén guānzhù nǐ", en: "New follower" };

// How the emails of the app look, with an invented link. Nothing is sent from here.
// Each one is in its own closed frame ("sandbox"), so its links and styles cannot touch the app.
export default async function EmailPreviewPage() {
  await requireAdmin();
  const siteUrl = getSiteUrl();
  const off = `${siteUrl}/email-off?example`;
  const previews: Array<{ name: { py: string; en: string }; words: EmailWords }> = [
    ...(Object.keys(EMAILS) as EmailKind[]).map((kind) => ({ name: NAMES[kind], words: EMAILS[kind] })),
    { name: FOLLOW, words: followEmailWords({ name: "Ama", picture: null, others: 0, showName: true, off }) },
    { name: FOLLOW, words: followEmailWords({ name: "Ama", picture: null, others: 2, showName: false, off }) },
  ];
  return (
    <section className="stack-page" aria-labelledby="emails-title">
      <PageHeader id="emails-title" back="/admin" title={{ py: "Kàn yóujiàn", en: "Email preview" }} help={{ py: "Zhǐ shì yùlǎn, bú huì fāsòng", en: "Preview only. Nothing is sent, and the links are invented." }} />
      {previews.map(({ name, words }, index) => (
        <article key={index} className="card form-stack">
          <h2><Bi label={name} /></h2>
          <p className="welcome-size">Subject: {words.subject}</p>
          <iframe className="email-frame" title={`Preview: ${name.en}`} sandbox="" srcDoc={emailHtml(words, { url: `${siteUrl}/example?token=0123456789-preview-only`, siteUrl, contact: CONTACT_EMAIL })} />
        </article>
      ))}
    </section>
  );
}
