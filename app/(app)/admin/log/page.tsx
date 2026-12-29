import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
import { Bi } from "@/components/Bi";
import { requireAdmin } from "@/lib/admin-log";
import { timeAgoLabel } from "@/lib/dates";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import "../admin.css";

// The last 100 things done in the admin room.
export default async function AdminLogPage() {
  await requireAdmin();
  const rows = await ifReady(() => prisma.adminLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 }), []);
  return (
    <section className="stack-page">
      <PageHeader back="/admin" title={{ py: "Cāozuò jìlù", en: "Activity log" }} help={{ py: "Nǐ zài guǎnlǐ yèmiàn zuò guo de shì", en: "What was done in the Admin room." }} />
      {rows.length === 0 && <div className="card"><Help label={{ py: "Hái méiyǒu jìlù", en: "Nothing yet. What you do in the Admin room will be here." }} /></div>}
      {rows.map((row) => (
        <div key={row.id} className="card form-stack">
          <div className="admin-row"><strong>{row.action}</strong><Bi label={timeAgoLabel(row.createdAt)} reportable={false} /></div>
          {row.detail && <p>{row.detail}</p>}
        </div>
      ))}
    </section>
  );
}
