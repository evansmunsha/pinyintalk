import { TeacherVideoButtons } from "@/components/AdminForms";
import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
import { TeachingVideoPlayer } from "@/components/TeachingVideoActions";
import { UserProfileLink } from "@/components/UserProfileLink";
import { requireAdmin } from "@/lib/admin-log";
import { fullDateLabel } from "@/lib/dates";
import prisma from "@/lib/prisma";
import { teachingVideosReady } from "@/lib/teaching-videos";
import { clock } from "@/lib/teaching-video-rules";
import "../admin.css";

// All teaching videos, reported ones first: who posted it, when, and the reports. The admin can hide or delete a video.
export default async function TeacherVideosPage() {
  // Permission check: other people see the normal "not found" page.
  await requireAdmin();
  const ready = await teachingVideosReady();
  const select = {
    id: true, title: true, description: true, seconds: true, bytes: true, hidden: true, createdAt: true,
    teacher: { select: { id: true, name: true, profileImageUrl: true } },
    reports: { where: { status: "open" }, orderBy: { createdAt: "desc" }, select: { id: true, note: true, createdAt: true, reporter: { select: { name: true } } } },
    _count: { select: { likes: true } },
  } as const;
  const [reported, others] = ready ? await Promise.all([
    prisma.teachingVideo.findMany({ where: { reports: { some: { status: "open" } } }, orderBy: { createdAt: "desc" }, take: 50, select }),
    prisma.teachingVideo.findMany({ where: { reports: { none: { status: "open" } } }, orderBy: { createdAt: "desc" }, take: 50, select }),
  ]) : [[], []];
  const videos = [...reported, ...others];

  return (
    <section className="teacher-applications">
      <PageHeader back="/admin" title={{ py: "Lǎoshī de shìpín", en: "Teacher videos" }} help={{ py: "Yǐncáng huò shānchú bù hǎo de shìpín", en: "Hide or delete a bad video. Reported ones are first." }} />
      {!ready && <div className="card"><Bi label={{ py: "Jiāoxué shìpín hái méi kāifàng", en: "Teaching videos are not set up yet. Open Setup check to see what is missing." }} reportable={false} /></div>}
      {ready && videos.length === 0 && <div className="card"><Bi label={{ py: "Hái méiyǒu shìpín", en: "No videos yet. Allow a teacher under People: Can post videos." }} reportable={false} /></div>}
      {videos.map((video) => (
        <article key={video.id} className="card form-stack">
          <UserProfileLink userId={video.teacher.id} name={video.teacher.name} imageUrl={video.teacher.profileImageUrl} size={40} />
          <strong>{video.title}</strong>
          {video.description && <p>{video.description}</p>}
          <Bi label={fullDateLabel(video.createdAt)} reportable={false} />
          <p className="admin-report-meta">{clock(video.seconds)} · {Math.max(1, Math.round(video.bytes / 1024 / 1024))} MB · {video._count.likes} likes</p>
          {video.hidden && <Help label={{ py: "Yǐ yǐncáng, xuéshēng kàn bu dào", en: "Hidden. Learners cannot see it." }} />}
          {video.reports.map((report) => <p key={report.id} className="app-quote"><strong>{report.reporter.name}, {fullDateLabel(report.createdAt).en}:</strong> {report.note}</p>)}
          <TeachingVideoPlayer videoId={video.id} />
          <TeacherVideoButtons videoId={video.id} hidden={video.hidden} reports={video.reports.length} />
        </article>
      ))}
    </section>
  );
}
