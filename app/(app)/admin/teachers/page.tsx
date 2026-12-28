import Link from "next/link";
import { TeacherChangeButtons, TeacherDecisionButtons } from "@/components/AdminForms";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { TeacherCountry, TeacherDetails } from "@/components/TeacherDetails";
import { TeacherVideo } from "@/components/TeacherVideo";
import { UserProfileLink } from "@/components/UserProfileLink";
import { requireAdmin } from "@/lib/admin-log";
import { fullDateLabel } from "@/lib/dates";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { isSafeLink } from "@/lib/teacher-options";
import "../admin.css";

const FILTERS = {
  pending: { py: "Děngdài", en: "Waiting" },
  more_information: { py: "Xūyào xìnxī", en: "Asked for more" },
  approved: { py: "Yǐ pīzhǔn", en: "Approved" },
  rejected: { py: "Yǐ jùjué", en: "Declined" },
  changes: { py: "Xiūgǎi", en: "Changes" },
} as const;
type Filter = keyof typeof FILTERS;

// Teacher applications, shown like a résumé, and changes that approved teachers want to make.
export default async function TeacherApplicationsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const raw = (await searchParams).filter;
  const filter: Filter = typeof raw === "string" && raw in FILTERS ? (raw as Filter) : "pending";

  const applications = filter === "changes" ? [] : await ifReady(() => prisma.teacherApplication.findMany({
    where: { status: filter },
    orderBy: { createdAt: filter === "pending" ? "asc" : "desc" },
    take: 50,
    select: { id: true, userId: true, note: true, reviewMessage: true, createdAt: true, reviewedAt: true, user: { select: { name: true, email: true, profileImageUrl: true } } },
  }), []);
  const profiles = await ifReady(() => prisma.teacherProfile.findMany({
    where: filter === "changes" ? { OR: [{ pendingCountry: { not: null } }, { pendingVideoPath: { not: null } }] } : { userId: { in: applications.map((item) => item.userId) } },
    include: { user: { select: { name: true, profileImageUrl: true } } },
  }), []);
  const byUser = new Map(profiles.map((profile) => [profile.userId, profile]));

  return (
    <section className="teacher-applications" aria-labelledby="teachers-title">
      <BackLink href="/admin" />
      <div className="teacher-heading">
        <h1 id="teachers-title"><Bi label={{ py: "Lǎoshī shēnqǐng", en: "Teacher applications" }} /></h1>
      </div>
      <div className="teacher-filters" role="group" aria-label="Filter applications">
        {Object.entries(FILTERS).map(([key, label]) => (
          <Link key={key} href={`/admin/teachers?filter=${key}`} className="button" aria-current={filter === key ? "page" : undefined}><Bi label={label} reportable={false} /></Link>
        ))}
      </div>
      {(filter === "changes" ? profiles : applications).length === 0 && (
        <div className="card teacher-empty"><Bi label={{ py: "Zhèlǐ méiyǒu shēnqǐng", en: "Nothing here right now." }} reportable={false} /></div>
      )}

      {filter === "changes" && profiles.map((profile) => (
        <article key={profile.userId} className="card form-stack">
          <UserProfileLink userId={profile.userId} name={profile.displayName} imageUrl={profile.user.profileImageUrl} size={48} />
          {profile.pendingCountry && (
            <div className="form-field">
              <Bi label={{ py: "Xīn guójiā", en: "New country" }} reportable={false} />
              <p>Now: <TeacherCountry country={profile.country} livingIn={null} /></p>
              <p>New: <TeacherCountry country={profile.pendingCountry} livingIn={null} /></p>
            </div>
          )}
          {profile.pendingVideoPath && (
            <div className="form-field">
              <Bi label={{ py: "Xīn shìpín", en: "New video" }} reportable={false} />
              <TeacherVideo userId={profile.userId} waiting />
            </div>
          )}
          <TeacherChangeButtons userId={profile.userId} />
        </article>
      ))}

      {applications.map((application) => {
        const profile = byUser.get(application.userId);
        return (
          <article key={application.id} className="card form-stack">
            <UserProfileLink userId={application.userId} name={profile?.displayName ?? application.user.name} imageUrl={application.user.profileImageUrl} size={64} />
            <p className="admin-report-meta">{application.user.name} · {application.user.email}</p>
            <Bi label={fullDateLabel(application.createdAt)} reportable={false} />
            {profile ? <TeacherDetails profile={profile} showLessons={false} /> : <p className="app-quote">{application.note}</p>}
            {profile?.lessonUrl && isSafeLink(profile.lessonUrl) && (
              <div className="form-field">
                <Bi label={{ py: "Kèchéng liànjiē", en: "Lesson link" }} reportable={false} />
                <a href={profile.lessonUrl} target="_blank" rel="noopener noreferrer nofollow" className="form-link">{profile.lessonUrl}</a>
              </div>
            )}
            {application.reviewMessage && <p className="app-quote">Your message: {application.reviewMessage}</p>}
            {filter === "pending" && <TeacherDecisionButtons applicationId={application.id} name={application.user.name} />}
          </article>
        );
      })}
    </section>
  );
}
