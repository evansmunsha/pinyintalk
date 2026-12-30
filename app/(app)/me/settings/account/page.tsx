import { EmailCard, PasswordCard } from "@/components/AccountForms";
import { Bi } from "@/components/Bi";
import { SettingsHeader } from "@/components/PageHeader";
import { emailsReady } from "@/lib/email";
import { getEmailStatus } from "@/lib/email-check";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { HELP } from "@/lib/ui-text";
import { fullDateLabel } from "@/lib/dates";
import { listWarnings } from "@/lib/warnings";

// Settings, Account and security: the email (read only), password, and warnings from the admin. My data and Delete account are under Settings, My data.
export default async function AccountSettingsPage() {
  const userId = await requireUserId();
  const [user, status, warnings] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true } }),
    getEmailStatus(userId),
    listWarnings(userId),
  ]);
  return (
    <section className="stack-page">
      <SettingsHeader title={{ py: "Yóuxiāng hé mìmǎ", en: "Email and password" }} help={HELP.settingsAccount} />
      {/* Warnings stay here, also after the person cleared the bell. Most people have none, and then nothing shows. */}
      {warnings.length > 0 && (
        <div className="card form-stack">
          <h2><Bi label={{ py: "Guǎnlǐyuán de jǐnggào", en: "Warnings from the admin" }} reportable={false} /></h2>
          <ul className="warning-list">
            {warnings.map((warning) => (
              <li key={warning.id} className="warning-line">
                <p className="break-words">{warning.message}</p>
                <time dateTime={warning.createdAt.toISOString()}><Bi label={fullDateLabel(warning.createdAt)} reportable={false} /></time>
              </li>
            ))}
          </ul>
        </div>
      )}
      <EmailCard email={user.email} confirmed={status === "checked"} canSend={status !== "off" && emailsReady()} />
      <PasswordCard />
    </section>
  );
}
