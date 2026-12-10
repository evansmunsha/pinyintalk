import { notFound } from "next/navigation";
import { Bi } from "@/components/Bi";
import { Pinyin } from "@/components/Pinyin";
import { PinyinText } from "@/components/PinyinText";
import { CommunityReportReviewButtons } from "@/components/CommunityReportReviewButtons";
import { isMistakeReportAdmin } from "@/lib/admin";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import "../admin.css";

export default async function CommunityReportsPage() {
  const userId = await requireUserId();
  if (!(await isMistakeReportAdmin(userId))) notFound();

  const reports = await prisma.communityContentReport.findMany({
    where: { status: "open" },
    orderBy: { createdAt: "asc" },
    include: {
      reporter: { select: { name: true, role: true, nativeSpeaker: true } },
      question: {
        select: {
          id: true,
          text: true,
          meaning: true,
          user: { select: { name: true } },
        },
      },
      response: {
        select: {
          id: true,
          text: true,
          examplePinyin: true,
          teacherName: true,
          question: {
            select: {
              text: true,
              meaning: true,
              user: { select: { name: true } },
            },
          },
        },
      },
    },
  });

  return (
    <section className="admin-reports" aria-labelledby="community-reports-title">

      {/* Heading */}
      <div className="teacher-heading">
        <h1 id="community-reports-title">
          <Bi
            label={{ py: "Dàjiā de bàogào", en: "Community post reports" }}
            align="start"
          />
        </h1>
        <p>Posts and replies flagged by learners or teachers.</p>
      </div>

      {/* Empty state */}
      {reports.length === 0 ? (
        <div className="card teacher-empty">
          <Bi
            label={{ py: "Méiyǒu kāifàng de bàogào.", en: "No open reports." }}
            align="start"
          />
        </div>
      ) : (
        <div className="admin-report-list">
          {reports.map((report) => {
            /* Determine what was reported: a question or a reply */
            const postOwner =
              report.question?.user.name ??
              report.response?.teacherName ??
              "unknown";
            const postText =
              report.question?.text ??
              report.response?.examplePinyin ??
              report.response?.text ??
              "";
            const postMeaning =
              report.question?.meaning ??
              report.response?.question.meaning ??
              null;
            const replyText = report.response
              ? report.response.examplePinyin ?? report.response.text
              : null;

            return (
              <article key={report.id} className="card admin-report-card">

                {/* Reporter + date */}
                <p className="admin-report-meta">
                  {report.reporter.name} ·{" "}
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

                {/* Reported post */}
                <p className="admin-report-meta">
                  <Bi
                    label={{
                      py: `Bàogào tiězi: ${postOwner}`,
                      en: `Reported post by ${postOwner}`,
                    }}
                    className="pair--small"
                  />
                </p>

                <div className="admin-report-text">
                  <Pinyin text={postText} reportable={false} />
                  {postMeaning && (
                    <p style={{ marginTop: "0.25rem", color: "var(--muted)", fontSize: "0.875rem" }}>
                      <PinyinText text={postMeaning} />
                    </p>
                  )}
                </div>

                {/* If this is a reply report, also show the reply */}
                {replyText && (
                  <div className="admin-report-text" style={{ marginTop: "0.25rem" }}>
                    <p className="admin-report-meta" style={{ marginBottom: "0.25rem" }}>
                      <Bi
                        label={{ py: "Bèi bàogào de huífù", en: "Reported reply" }}
                        className="pair--small"
                      />
                    </p>
                    <Pinyin text={replyText} reportable={false} />
                  </div>
                )}

                {/* Optional note from the reporter */}
                {report.note && (
                  <div className="admin-report-note">{report.note}</div>
                )}

                {/* Mark fixed / Reject */}
                <CommunityReportReviewButtons reportId={report.id} />
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
