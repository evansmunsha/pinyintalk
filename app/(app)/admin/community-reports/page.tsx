import { PageHeader } from "@/components/PageHeader";
import { Bi } from "@/components/Bi";
import { Pinyin } from "@/components/Pinyin";
import { PinyinText } from "@/components/PinyinText";
import { PostModerationButtons } from "@/components/AdminForms";
import { requireAdmin } from "@/lib/admin-log";
import { APP_TIME_ZONE } from "@/lib/config";
import prisma from "@/lib/prisma";
import "../admin.css";

export default async function CommunityReportsPage() {
  await requireAdmin();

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
          user: { select: { id: true, name: true } },
        },
      },
      response: {
        select: {
          id: true,
          text: true,
          examplePinyin: true,
          teacherName: true,
          teacherId: true,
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
      <PageHeader id="community-reports-title" back="/admin" title={{ py: "Dàjiā de bàogào", en: "Community post reports" }} help={{ py: "Bèi bàogào de tiězi hé huífù", en: "Posts and replies that people reported." }} />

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
              (report.response?.examplePinyin ? report.response.text : null);

            return (
              <article key={report.id} className="card admin-report-card">

                {/* Reporter + date */}
                <p className="admin-report-meta">
                  {report.reporter.name} ·{" "}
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
                  <Pinyin text={postText} reportable={false /* no flag: words of a person */} />
                  {postMeaning && (
                    <p className="text-help" style={{ marginTop: "0.25rem", color: "var(--muted)" }}>
                      <PinyinText text={postMeaning} />
                    </p>
                  )}
                </div>


                {/* Optional note from the reporter */}
                {report.note && (
                  <div className="admin-report-note">{report.note}</div>
                )}

                {/* Remove, warn, dismiss or suspend */}
                <PostModerationButtons
                  reportId={report.id}
                  owner={report.question ? report.question.user : report.response?.teacherId ? { id: report.response.teacherId, name: report.response.teacherName } : null}
                />
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
