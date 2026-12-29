import { LooseVideo } from "@/components/AdminForms";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { requireAdmin } from "@/lib/admin-log";
import { fullDateLabel } from "@/lib/dates";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { listAllVideos, videoToken, type StoredVideo } from "@/lib/video";
import "../admin.css";

const DAY = 86_400_000;

// The files no application uses, or a message when that cannot be known for sure.
// Then no file is shown as loose, so nobody deletes a video that is still needed.
async function findLoose(): Promise<StoredVideo[] | string> {
  if (!videoToken()) return "The video store is not connected. Please check the setting in Vercel.";
  try {
    const [videos, profiles] = await Promise.all([
      listAllVideos(),
      ifReady(() => prisma.teacherProfile.findMany({ select: { videoPath: true, pendingVideoPath: true } }), null),
    ]);
    if (profiles === null) return "The teacher table is not in the database yet.";
    const used = new Set(profiles.flatMap((profile) => [profile.videoPath, profile.pendingVideoPath]));
    return videos.filter((video) => !used.has(video.path)).sort((a, b) => b.sentAt.getTime() - a.sentAt.getTime());
  } catch (error) {
    console.error("[admin] could not list the videos:", error);
    return "The videos could not be read. Please try again later.";
  }
}

// Video files in the private store that no application points to. Nothing is deleted by itself.
export default async function LooseVideosPage() {
  // Permission check: other people see the normal "not found" page.
  await requireAdmin();
  const loose = await findLoose();
  const videos = typeof loose === "string" ? [] : loose;
  const people = await prisma.user.findMany({ where: { id: { in: [...new Set(videos.map((video) => video.userId))] } }, select: { id: true, name: true, email: true } });
  const byId = new Map(people.map((person) => [person.id, person]));
  const now = new Date().getTime();

  return (
    <section className="teacher-applications" aria-labelledby="videos-title">
      <BackLink href="/admin" />
      <div className="teacher-heading">
        <h1 id="videos-title"><Bi label={{ py: "Duōyú de shìpín", en: "Loose videos" }} reportable={false} /></h1>
        <p>These video files belong to no application. You can watch them and delete them to save space.</p>
      </div>
      {typeof loose === "string" && <p className="card" role="alert">{loose}</p>}
      {typeof loose !== "string" && videos.length === 0 && <div className="card teacher-empty"><Bi label={{ py: "Méiyǒu duōyú de shìpín", en: "No loose videos." }} reportable={false} /></div>}
      {videos.map((video) => {
        const person = byId.get(video.userId);
        return (
          <article key={video.path} className="card form-stack">
            <strong>{person ? person.name : "This account was deleted"}</strong>
            <p className="admin-report-meta">{person ? `${person.email} · ` : ""}{video.megabytes} MB</p>
            <Bi label={fullDateLabel(video.sentAt)} reportable={false} />
            {now - video.sentAt.getTime() < DAY && <p className="form-help">This video is less than one day old. The person may still be filling in the form, so please wait before you delete it.</p>}
            <LooseVideo path={video.path} />
          </article>
        );
      })}
    </section>
  );
}
