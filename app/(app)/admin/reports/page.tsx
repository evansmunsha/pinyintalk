import { notFound } from "next/navigation";
import { Bi } from "@/components/Bi";
import { Pinyin } from "@/components/Pinyin";
import { ReportStatusButtons } from "@/components/ReportStatusButtons";
import { isMistakeReportAdmin } from "@/lib/admin";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import "../admin.css";

export default async function MistakeReportsPage() {
  const userId = await requireUserId();
  if (!(await isMistakeReportAdmin(userId))) notFound();

  const reports = await prisma.mistakeReport.findMany({
    where: { status: "open", targetType: "app_label" },
    orderBy: { createdAt: "asc" },
    include: { user: { select: { name: true, email: true } } },
  });

  return (
    <section className="admin-reports" aria-labelledby="reports-title">

      {/* Heading */}
      <div className="teacher-heading">
        <h1 id="reports-title">
          <Bi
            label={{ py: "Kāifàng cuòwù bàogào", en: "Open mistake reports" }}
            align="start"
          />
        </h1>
        <p>Mistakes flagged by learners on app labels and pinyin text.</p>
      </div>

      {/* Empty state */}
      {reports.length === 0 ? (
        <div className="card teacher-empty">
          <Bi
            label={{
              py: "Xiànzài méiyǒu wèi chǔlǐ de bàogào.",
              en: "There are no open reports.",
            }}
            align="start"
          />
        </div>
      ) : (
        <div className="admin-report-list">
          {reports.map((report) => (
            <article key={report.id} className="card admin-report-card">

              {/* Reporter + page + date */}
              <p className="admin-report-meta">
                {report.user.name} · {report.user.email} · {report.page}
              </p>
              <p className="admin-report-meta">
                <time dateTime={report.createdAt.toISOString()}>
                  {report.createdAt.toLocaleString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
              </p>

              {/* The flagged text */}
              <div className="admin-report-text">
                <p
                  className="admin-report-meta"
                  style={{ marginBottom: "0.25rem" }}
                >
                  <Bi
                    label={{ py: "Bèi biāojì de wénzì", en: "Reported text" }}
                    className="pair--small"
                  />
                </p>
                <Pinyin text={report.exactText} reportable={false} />
              </div>

              {/* Optional note from the reporter */}
              {report.note && (
                <div className="admin-report-note">{report.note}</div>
              )}

              {/* Mark fixed / Reject */}
              <ReportStatusButtons reportId={report.id} />
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
