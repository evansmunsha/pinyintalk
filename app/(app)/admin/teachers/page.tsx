import Link from "next/link";
import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
import { DeleteVideoButton, TeacherChangeButtons, TeacherDecisionButtons } from "@/components/AdminForms";
import { Bi } from "@/components/Bi";
import { TeacherCountry, TeacherDetails } from "@/components/TeacherDetails";
import { TeacherVideo } from "@/components/TeacherVideo";
import { UserProfileLink } from "@/components/UserProfileLink";
import { requireAdmin } from "@/lib/admin-log";
import { fullDateLabel } from "@/lib/dates";
import { isSafeLink } from "@/lib/links";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import "../admin.css";

const FILTERS = {
  pending: { py: "Děngdài", en: "Waiting" },
  more_information: { py: "Xūyào xìnxī", en: "Asked for more" },
  approved: { py: "Yǐ pīzhǔn", en: "Approved" },
  rejected: { py: "Yǐ jùjué", en: "Declined" },
  changes: { py: "Xiūgǎi", en: "Changes" },
} as const;
type Filter = keyof typeof FILTERS;

// Teacher applications, shown like a résumé with the private video first, and new countries of approved teachers.
// This is the only page that shows an application video.
export default async function TeacherApplicationsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // Permission check: other people see the normal "not found" page.
  await requireAdmin();
  const raw = (await searchParams).filter;
  const filter: Filter = typeof raw === "string" && raw in FILTERS ? (raw as Filter) : "pending";

  const applications = filter === "changes" ? [] : await ifReady(() => prisma.teacherApplication.findMany({
    where: { status: filter },
    orderBy: { createdAt: filter === "pending" ? "asc" : "desc" },
    take: 50,
    select: { id: true, userId: true, status: true, note: true, reviewMessage: true, createdAt: true, reviewedAt: true, user: { select: { name: true, email: true, profileImageUrl: true } } },
  }), []);
  const profiles = await ifReady(() => prisma.teacherProfile.findMany({
    where: filter === "changes" ? { pendingCountry: { not: null } } : { userId: { in: applications.map((item) => item.userId) } },
    include: { user: { select: { name: true, profileImageUrl: true } } },
  }), []);
  // The saved video belongs to a person's newest application, so older cards never show it.
  const newest = await ifReady(() => prisma.teacherApplication.findMany({
    where: { userId: { in: applications.map((item) => item.userId) } },
    orderBy: { createdAt: "desc" },
    distinct: ["userId"],
    select: { id: true },
  }), []);
  const newestIds = new Set(newest.map((item) => item.id));
  const byUser = new Map(profiles.map((profile) => [profile.userId, profile]));

  return (
    <section className="teacher-applications" aria-labelledby="teachers-title">
      <PageHeader id="teachers-title" back="/admin" title={{ py: "Lǎoshī shēnqǐng", en: "Teacher applications" }} help={{ py: "Kàn shìpín hé huídá, zài juédìng", en: "Look at the video and the answers, then decide." }} />
      <div className="tab-row tab-row--many" role="group" aria-label="Filter applications">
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
              <p>Xiànzài / Now: <TeacherCountry country={profile.country} livingIn={null} /></p>
              <p>Xīn de / New: <TeacherCountry country={profile.pendingCountry} livingIn={null} /></p>
            </div>
          )}
          <TeacherChangeButtons userId={profile.userId} />
        </article>
      ))}

      {applications.map((application) => {
        const profile = byUser.get(application.userId);
        const isNewest = newestIds.has(application.id);
        const hasVideo = isNewest && Boolean(profile?.videoPath);
        const decided = application.status === "approved" || application.status === "rejected";
        return (
          <article key={application.id} className="card form-stack">
            <UserProfileLink userId={application.userId} name={profile?.displayName ?? application.user.name} imageUrl={application.user.profileImageUrl} size={64} />
            <p className="admin-report-meta">{application.user.name} · {application.user.email}</p>
            <Bi label={fullDateLabel(application.createdAt)} reportable={false} />
            {hasVideo && <TeacherVideo userId={application.userId} />}
            {isNewest && !hasVideo && profile && (
              <Bi label={profile.videoDeletedAt ? { py: "Shìpín yǐ shānchú", en: `Video deleted on ${fullDateLabel(profile.videoDeletedAt).en}` } : { py: "Méiyǒu shìpín", en: "No video was sent" }} reportable={false} />
            )}
            {profile ? <TeacherDetails profile={profile} showLessons={false} links={false} /> : <p className="app-quote">{application.note}</p>}
            {profile?.lessonUrl && isSafeLink(profile.lessonUrl) && (
              <div className="form-field">
                <Bi label={{ py: "Kèchéng liànjiē", en: "Lesson link" }} reportable={false} />
                <a href={profile.lessonUrl} target="_blank" rel="noopener noreferrer nofollow" className="form-link">{profile.lessonUrl}</a>
              </div>
            )}
            {application.reviewMessage && <div className="app-quote"><Bi label={{ py: "Nǐ de xiāoxi", en: "Your message" }} reportable={false} /><p>{application.reviewMessage}</p></div>}
            {filter === "pending" && profile?.nativeMandarin && <Help label={{ py: "Zhège rén shuō Zhōngwén shì mǔyǔ", en: "Mandarin is their first language. If you approve, they also get the Native speaker badge." }} />}
            {filter === "pending" && <TeacherDecisionButtons applicationId={application.id} name={application.user.name} hasVideo={hasVideo} />}
            {hasVideo && decided && <Bi label={{ py: "Kěyǐ shānchú shìpín le", en: "You can delete the video now to save space." }} reportable={false} />}
            {hasVideo && <DeleteVideoButton applicationId={application.id} />}
          </article>
        );
      })}
    </section>
  );
}
