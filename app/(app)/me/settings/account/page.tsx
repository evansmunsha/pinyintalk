import { DataCard, EmailCard, PasswordCard } from "@/components/AccountForms";
import { SettingsHeader } from "@/components/PageHeader";
import { emailsReady } from "@/lib/email";
import { getEmailStatus } from "@/lib/email-check";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { HELP } from "@/lib/ui-text";

// Settings, Account and security: the email (read only), password, my data and Delete account.
export default async function AccountSettingsPage() {
  const userId = await requireUserId();
  const [user, status] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true } }),
    getEmailStatus(userId),
  ]);
  return (
    <section className="stack-page">
      <SettingsHeader title={{ py: "Zhànghào hé ānquán", en: "Account and security" }} help={HELP.settingsAccount} />
      <EmailCard email={user.email} confirmed={status === "checked"} canSend={status !== "off" && emailsReady()} />
      <PasswordCard />
      <DataCard />
    </section>
  );
}
