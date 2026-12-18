// PATH: app/(app)/admin/teachers/page.tsx
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bi } from "@/components/Bi";
import { TeacherApplicationReviewButtons } from "@/components/TeacherApplicationReviewButtons";
import { isMistakeReportAdmin } from "@/lib/admin";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import "../admin.css";

type Filter = "pending" | "approved" | "rejected";

function isFilter(value: unknown): value is Filter {
  return value === "pending" || value === "approved" || value === "rejected";
}

export default async function TeacherApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const userId = await requireUserId();
  if (!(await isMistakeReportAdmin(userId))) notFound();

  const params = await searchParams;
  const raw = params.filter;
  const filter: Filter = isFilter(raw) ? raw : "pending";

  const applications = await prisma.teacherApplication.findMany({
    where: { status: filter },
    orderBy: { createdAt: filter === "pending" ? "asc" : "desc" },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          profileImageUrl: true,
        },
      },
      reviewer: {
        select: { name: true },
      },
    },
  });

  const tabs: { filter: Filter; label: { py: string; en: string } }[] = [
    { filter: "pending",  label: { py: "Děngdài", en: "Pending" } },
    { filter: "approved", label: { py: "Yǐ pīzhǔn", en: "Approved" } },
    { filter: "rejected", label: { py: "Yǐ jùjué", en: "Declined" } },
  ];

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
        <p>Review applications from learners who want to teach.</p>
      </div>

      {/* Filter tabs */}
      <div className="teacher-filters" role="group" aria-label="Filter applications">
        {tabs.map((tab) => (
          <Link
            key={tab.filter}
            href={`/admin/teachers?filter=${tab.filter}`}
            className="button"
            aria-pressed={filter === tab.filter}
          >
            <Bi label={tab.label} />
          </Link>
        ))}
      </div>

      {/* Empty state */}
      {applications.length === 0 ? (
        <div className="card teacher-empty">
          <Bi
            label={{
              py: "Méiyǒu fúhé tiáojiàn de shēnqǐng.",
              en: "No applications in this category.",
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
                  <h2>
                    <Link href={`/people/${encodeURIComponent(app.user.id)}`} style={{ textDecoration: "underline" }}>
                      {app.user.name}
                    </Link>
                  </h2>
                  <span>{app.user.email}</span>
                </div>
                <span className="teacher-status">
                  <Bi label={tabs.find((t) => t.filter === app.status)?.label ?? { py: app.status, en: app.status }} />
                </span>
              </div>

              {/* Full detail list */}
              <dl className="teacher-details">

                {app.note && (
                  <div className="teacher-detail">
                    <dt><Bi label={{ py: "Liúyán", en: "Message" }} /></dt>
                    <dd>{app.note}</dd>
                  </div>
                )}

                {app.studyExperience && (
                  <div className="teacher-detail">
                    <dt><Bi label={{ py: "Xuéxí jīnglì", en: "Study experience" }} /></dt>
                    <dd>{app.studyExperience}</dd>
                  </div>
                )}

                {app.teachingExperience && (
                  <div className="teacher-detail">
                    <dt><Bi label={{ py: "Jiāoxué jīnglì", en: "Teaching experience" }} /></dt>
                    <dd>{app.teachingExperience}</dd>
                  </div>
                )}

                {app.languages.length > 0 && (
                  <div className="teacher-detail">
                    <dt><Bi label={{ py: "Yǔyán", en: "Languages" }} /></dt>
                    <dd>{app.languages.join(", ")}</dd>
                  </div>
                )}

                {app.teachingTopics.length > 0 && (
                  <div className="teacher-detail">
                    <dt><Bi label={{ py: "Jiāoxué zhǔtí", en: "Teaching topics" }} /></dt>
                    <dd>{app.teachingTopics.join(", ")}</dd>
                  </div>
                )}

                {app.lessonLinks.length > 0 && (
                  <div className="teacher-detail">
                    <dt><Bi label={{ py: "Kèchéng liànjiē", en: "Lesson links" }} /></dt>
                    <dd>
                      {app.lessonLinks.map((link, i) => (
                        <span key={i} style={{ display: "block", overflowWrap: "anywhere" }}>
                          <a
                            href={link}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: "var(--green)", textDecoration: "underline" }}
                          >
                            {link}
                          </a>
                        </span>
                      ))}
                    </dd>
                  </div>
                )}

                <div className="teacher-detail">
                  <dt><Bi label={{ py: "Shēnqǐng rìqī", en: "Applied" }} /></dt>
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

                {/* Reviewer info — shown for approved / rejected */}
                {app.reviewedAt && app.reviewer && (
                  <div className="teacher-detail">
                    <dt>
                      <Bi label={
                        app.status === "approved"
                          ? { py: "Pīzhǔn rén", en: "Approved by" }
                          : { py: "Jùjué rén", en: "Declined by" }
                      } />
                    </dt>
                    <dd>
                      {app.reviewer.name} ·{" "}
                      <time dateTime={app.reviewedAt.toISOString()}>
                        {app.reviewedAt.toLocaleString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </time>
                    </dd>
                  </div>
                )}

                {/* Decline reason — shown for rejected */}
                {app.status === "rejected" && app.reviewMessage && (
                  <div className="teacher-detail">
                    <dt><Bi label={{ py: "Jùjué yuányīn", en: "Reason given" }} /></dt>
                    <dd>{app.reviewMessage}</dd>
                  </div>
                )}

              </dl>

              {/* Action buttons — only for pending */}
              {app.status === "pending" && (
                <TeacherApplicationReviewButtons applicationId={app.id} />
              )}

            </article>
          ))}
        </div>
      )}

    </section>
  );
}
