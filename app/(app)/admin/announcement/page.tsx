import { AnnouncementForm } from "@/components/AdminForms";
import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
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
      <PageHeader back="/admin" title={{ py: "Gōnggào", en: "Announcement" }} help={{ py: "Suǒyǒu rén dōu huì kàndào", en: "A message at the top of the app, for everybody." }} />
      <div className="card form-stack">
        <Bi label={{ py: "Xiànzài de gōnggào", en: "Shown now" }} reportable={false} />
        {active ? <div className="app-quote"><Bi label={active} reportable={false} /></div> : <Help label={{ py: "Xiànzài méiyǒu gōnggào", en: "Nothing is shown right now." }} />}
      </div>
      <AnnouncementForm active={Boolean(active)} />
    </section>
  );
}
