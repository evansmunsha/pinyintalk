import { DataCard, EmailCard, PasswordCard } from "@/components/AccountForms";
import { BackToSettings } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { emailsReady } from "@/lib/email";
import { getEmailStatus } from "@/lib/email-check";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

// Settings, Account and security: the email (read only), password, my data and Delete account.
export default async function AccountSettingsPage() {
  const userId = await requireUserId();
  const [user, status] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true } }),
    getEmailStatus(userId),
  ]);
  return (
    <section className="stack-page">
      <BackToSettings />
      <h1><Bi label={{ py: "Zhànghào hé ānquán", en: "Account and security" }} /></h1>
      <EmailCard email={user.email} confirmed={status === "checked"} canSend={status !== "off" && emailsReady()} />
      <PasswordCard />
      <DataCard />
    </section>
  );
}
