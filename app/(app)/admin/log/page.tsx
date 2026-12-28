import { BackLink } from "@/components/BackLink";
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
      <BackLink href="/admin" />
      <h1><Bi label={{ py: "Cāozuò jìlù", en: "Activity log" }} /></h1>
      {rows.length === 0 && <div className="card">Nothing yet. What you do in the admin room will be listed here.</div>}
      {rows.map((row) => (
        <div key={row.id} className="card form-stack">
          <div className="admin-row"><strong>{row.action}</strong><Bi label={timeAgoLabel(row.createdAt)} reportable={false} /></div>
          {row.detail && <p>{row.detail}</p>}
        </div>
      ))}
    </section>
  );
}
