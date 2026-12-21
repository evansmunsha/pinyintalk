// PATH: app/(app)/admin/user-reports/page.tsx
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UserRoundX } from "lucide-react";
import { Bi } from "@/components/Bi";
import { UserReportAdminActions } from "@/components/UserReportAdminActions";
import { isMistakeReportAdmin } from "@/lib/admin";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import "../admin.css";

// Reports that one learner filed about another learner.
// Newest first. The status column is a plain string: "open" by default,
// "dismissed" after the admin closes it. No schema change is needed.
export default async function UserReportsPage() {
  const userId = await requireUserId();
  if (!(await isMistakeReportAdmin(userId))) notFound();

  const reports = await prisma.userReport.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      reporter: { select: { id: true, name: true, email: true, profileImageUrl: true } },
      reportedUser: { select: { id: true, name: true, email: true, profileImageUrl: true } },
    },
  });

  const openCount = reports.filter((report) => report.status === "open").length;

  return (
    <section className="admin-reports" aria-labelledby="user-reports-title">

      {/* Heading */}
      <div className="teacher-heading">
        <h1 id="user-reports-title">
          <Bi label={{ py: "Yònghù bàogào", en: "User reports" }} align="start" />
        </h1>
        <p>Reports learners filed about other learners. {openCount} still open.</p>
      </div>

      {/* Empty state */}
      {reports.length === 0 ? (
        <div className="card teacher-empty">
          <UserRoundX size={24} aria-hidden="true" />
          <Bi label={{ py: "Hái méiyǒu yònghù bàogào.", en: "No user reports yet." }} align="start" />
          <p>When someone reports another learner, the report will appear here.</p>
        </div>
      ) : (
        <div className="teacher-list">
          {reports.map((report) => (
            <article key={report.id} className="card teacher-card">

              {/* Reported person row */}
              <div className="teacher-person">
                <div className="teacher-avatar" aria-hidden="true">
                  {report.reportedUser.profileImageUrl ? (
                    <Image
                      src={report.reportedUser.profileImageUrl}
                      alt=""
                      width={48}
                      height={48}
                      unoptimized
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  ) : (
                    <span>{report.reportedUser.name.trim().charAt(0).toUpperCase() || "?"}</span>
                  )}
                </div>
                <div>
                  <h2>
                    <Link href={`/people/${encodeURIComponent(report.reportedUser.id)}`} style={{ textDecoration: "underline" }}>
                      {report.reportedUser.name}
                    </Link>
                  </h2>
                  <span>{report.reportedUser.email}</span>
                </div>
                <span className="teacher-status">
                  <Bi
                    label={
                      report.status === "open"
                        ? { py: "Wèi chǔlǐ", en: "Open" }
                        : { py: "Yǐ guānbì", en: "Closed" }
                    }
                  />
                </span>
              </div>

              {/* Report details */}
              <dl className="teacher-details">
                <div className="teacher-detail">
                  <dt><Bi label={{ py: "Bèi bàogào rén", en: "Reported user" }} /></dt>
                  <dd>{report.reportedUser.name} ({report.reportedUser.email})</dd>
                </div>
                <div className="teacher-detail">
                  <dt><Bi label={{ py: "Bào gào rén", en: "Reported by" }} /></dt>
                  <dd>
                    <Link href={`/people/${encodeURIComponent(report.reporter.id)}`} style={{ color: "var(--green)", textDecoration: "underline" }}>
                      {report.reporter.name}
                    </Link>{" "}
                    ({report.reporter.email})
                  </dd>
                </div>
                <div className="teacher-detail">
                  <dt><Bi label={{ py: "Shuōmíng", en: "Note" }} /></dt>
                  <dd>{report.note}</dd>
                </div>
                <div className="teacher-detail">
                  <dt><Bi label={{ py: "Rìqī", en: "Date" }} /></dt>
                  <dd>
                    <time dateTime={report.createdAt.toISOString()}>
                      {report.createdAt.toLocaleString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </time>
                  </dd>
                </div>
              </dl>

              {/* Actions — always visible so an open report can also be reviewed later */}
              <UserReportAdminActions
                reportId={report.id}
                reportedUserId={report.reportedUser.id}
                reportedUserName={report.reportedUser.name}
              />

            </article>
          ))}
        </div>
      )}

    </section>
  );
}
