import { DataCard, EmailCard, PasswordCard } from "@/components/AccountForms";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { getEmailStatus } from "@/lib/email-check";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

// Email, password, data download and account deletion.
export default async function AccountPage() {
  const userId = await requireUserId();
  const [user, status] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true } }),
    getEmailStatus(userId),
  ]);
  return (
    <section className="stack-page">
      <BackLink href="/me" />
      <h1><Bi label={{ py: "Zhànghào hé ānquán", en: "Account and security" }} /></h1>
      <EmailCard email={user.email} status={status} />
      <PasswordCard />
      <DataCard />
    </section>
  );
}
