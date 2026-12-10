import { notFound } from "next/navigation";
import Image from "next/image";
import { Bi } from "@/components/Bi";
import { TeacherApplicationReviewButtons } from "@/components/TeacherApplicationReviewButtons";
import { isMistakeReportAdmin } from "@/lib/admin";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import "../admin.css";

export default async function TeacherApplicationsPage() {
  const userId = await requireUserId();
  if (!(await isMistakeReportAdmin(userId))) notFound();

  const applications = await prisma.teacherApplication.findMany({
    where: { status: "pending" },
    orderBy: { createdAt: "asc" },
    include: {
      user: { select: { name: true, email: true, role: true, profileImageUrl: true } },
    },
  });

  return (
    <section className="teacher-applications" aria-labelledby="teachers-title">

      {/* Heading */}
      <div className="teacher-heading">
        <h1 id="teachers-title">
          <Bi
            label={{ py: "Lǎoshī shēnqǐng", en: "Teacher applications" }}
            align="start"
          />
        </h1>
        <p>Review pending applications from learners who want to teach.</p>
      </div>

      {/* Empty state */}
      {applications.length === 0 ? (
        <div className="card teacher-empty">
          <Bi
            label={{
              py: "Méiyǒu děngdài shěnchá de shēnqǐng.",
              en: "No pending applications.",
            }}
            align="start"
          />
        </div>
      ) : (
        <div className="teacher-list">
          {applications.map((app) => (
            <article key={app.id} className="card teacher-card">

              {/* Applicant row */}
              <div className="teacher-person">
                <div className="teacher-avatar" aria-hidden="true">
                  {app.user.profileImageUrl ? (
                    <Image
                      src={app.user.profileImageUrl}
                      alt=""
                      width={48}
                      height={48}
                      unoptimized
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  ) : (
                    <span>{app.user.name.trim().charAt(0).toUpperCase() || "?"}</span>
                  )}
                </div>
                <div>
                  <h2>{app.user.name}</h2>
                  <span>{app.user.email}</span>
                </div>
                <span className="teacher-status">
                  <Bi label={{ py: "Děngdài", en: "Pending" }} />
                </span>
              </div>

              {/* Detail list */}
              <dl className="teacher-details">
                <div className="teacher-detail">
                  <dt>
                    <Bi label={{ py: "Liúyán", en: "Message" }} />
                  </dt>
                  <dd>{app.note}</dd>
                </div>
                <div className="teacher-detail">
                  <dt>
                    <Bi label={{ py: "Shēnqǐng rìqī", en: "Applied" }} />
                  </dt>
                  <dd>
                    <time dateTime={app.createdAt.toISOString()}>
                      {app.createdAt.toLocaleString("en-GB", {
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

              {/* Approve / Reject buttons */}
              <TeacherApplicationReviewButtons applicationId={app.id} />
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
