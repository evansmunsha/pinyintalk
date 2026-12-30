import { Bi } from "@/components/Bi";
import { PageHeader } from "@/components/PageHeader";
import { requireAdmin } from "@/lib/admin-log";
import { CONTACT_EMAIL } from "@/lib/contact";
import { EMAILS, emailHtml, type EmailKind } from "@/lib/email-layout";
import { getSiteUrl } from "@/lib/site";

const NAMES: Record<EmailKind, { py: string; en: string }> = {
  reset: { py: "Wàngjì mìmǎ", en: "Forgot password" },
  verify: { py: "Quèrèn yóuxiāng", en: "Confirm your email" },
  change: { py: "Huàn yóuxiāng", en: "Change your email" },
};

// How the emails of the app look, with an invented link. Nothing is sent from here.
// Each one is in its own closed frame ("sandbox"), so its links and styles cannot touch the app.
export default async function EmailPreviewPage() {
  await requireAdmin();
  const siteUrl = getSiteUrl();
  return (
    <section className="stack-page" aria-labelledby="emails-title">
      <PageHeader id="emails-title" back="/admin" title={{ py: "Kàn yóujiàn", en: "Email preview" }} help={{ py: "Zhǐ shì yùlǎn, bú huì fāsòng", en: "Preview only. Nothing is sent, and the links are invented." }} />
      {(Object.keys(EMAILS) as EmailKind[]).map((kind) => (
        <article key={kind} className="card form-stack">
          <h2><Bi label={NAMES[kind]} reportable={false} /></h2>
          <p className="welcome-size">Subject: {EMAILS[kind].subject}</p>
          <iframe className="email-frame" title={`Preview: ${NAMES[kind].en}`} sandbox="" srcDoc={emailHtml(EMAILS[kind], { url: `${siteUrl}/example?token=0123456789-preview-only`, siteUrl, contact: CONTACT_EMAIL })} />
        </article>
      ))}
    </section>
  );
}
