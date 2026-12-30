import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Bi } from "@/components/Bi";
import { Pinyin } from "@/components/Pinyin";
import { ReportStatusButtons } from "@/components/ReportStatusButtons";
import { requireAdmin } from "@/lib/admin-log";
import { labelKey } from "@/lib/label-key";
import labelList from "@/lib/data/label-list.json";
import { APP_TIME_ZONE } from "@/lib/config";
import prisma from "@/lib/prisma";
import { SOUND_NOTE } from "@/lib/report-words";
import "../admin.css";

export default async function MistakeReportsPage() {
  await requireAdmin();

  const editable = new Set(labelList.map((label) => labelKey(label.py, label.en)));
  // New reports carry the label's key. For older ones it is worked out from the reported words.
  const correctionKey = (report: { targetId: string | null; exactText: string }) => {
    const [py = "", ...en] = report.exactText.split(/\r?\n/);
    return [report.targetId ?? "", labelKey(py, en.join("\n"))].find((key) => editable.has(key));
  };
  const reports = await prisma.mistakeReport.findMany({
    where: { status: "open", targetType: "app_label" },
    orderBy: { createdAt: "asc" },
    include: { user: { select: { name: true, email: true } } },
  });

  return (
    <section className="admin-reports" aria-labelledby="reports-title">
      <PageHeader id="reports-title" back="/admin" title={{ py: "Cuòwù bàogào", en: "Open mistake reports" }} help={{ py: "Dàjiā zhǎodào de pīnyīn huò wénzì cuòwù", en: "Mistakes that people found in the pinyin or the words." }} />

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
                      timeZone: APP_TIME_ZONE,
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

              {report.note?.startsWith(SOUND_NOTE) && (
                <Link href="/admin/sounds" className="button"><Bi label={{ py: "Jiǎnchá shēngyīn", en: "Check the sounds" }} reportable={false} /></Link>
              )}
              {/* Labels from the code can be corrected right away. Lesson words are corrected under Lessons. */}
              {correctionKey(report) && (
                <Link href={`/admin/labels?key=${encodeURIComponent(correctionKey(report)!)}`} className="button"><Bi label={{ py: "Gǎi biāoqiān", en: "Correct this label" }} reportable={false} /></Link>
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
