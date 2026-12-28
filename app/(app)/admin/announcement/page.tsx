import { AnnouncementForm } from "@/components/AdminForms";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { requireAdmin } from "@/lib/admin-log";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import "../admin.css";

// Show one short message at the top of the app for everybody.
export default async function AnnouncementPage() {
  await requireAdmin();
  const active = await ifReady(() => prisma.announcement.findFirst({ where: { active: true }, orderBy: { createdAt: "desc" } }), null);
  return (
    <section className="stack-page">
      <BackLink href="/admin" />
      <h1><Bi label={{ py: "Gōnggào", en: "Announcement" }} /></h1>
      <div className="card form-stack">
        <Bi label={{ py: "Xiànzài de gōnggào", en: "Shown now" }} reportable={false} />
        {active ? <div className="app-quote"><Bi label={active} reportable={false} /></div> : <p>Nothing is shown right now.</p>}
      </div>
      <AnnouncementForm active={Boolean(active)} />
    </section>
  );
}
