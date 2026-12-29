import { LooseVideo } from "@/components/AdminForms";
import { Bi, ErrorBox } from "@/components/Bi";
import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
import { requireAdmin } from "@/lib/admin-log";
import { fullDateLabel } from "@/lib/dates";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { listAllVideos, videoToken, type StoredVideo } from "@/lib/video";
import type { Label } from "@/lib/ui-text";
import "../admin.css";

const DAY = 86_400_000;

type Found = { loose: StoredVideo[]; drafts: (StoredVideo & { changedAt: Date })[] };

// Sorts the files that no application uses into two groups, or gives a message when that cannot be known for sure.
// Then no file is shown, so nobody deletes a video that is still needed.
async function findVideos(): Promise<Found | string> {
  if (!videoToken()) return "The video store is not connected. Please check the setting in Vercel.";
  try {
    // The files are read first. A video that joins a form while we read is then never shown as loose.
    const videos = await listAllVideos();
    const [profiles, drafts] = await Promise.all([
      ifReady(() => prisma.teacherProfile.findMany({ select: { videoPath: true, pendingVideoPath: true } }), null),
      // Before the database push there are no drafts.
      ifReady(() => prisma.teacherDraft.findMany({ where: { videoPath: { not: null } }, select: { videoPath: true, updatedAt: true } }), []),
    ]);
    if (profiles === null) return "The teacher table is not in the database yet.";
    const used = new Set(profiles.flatMap((profile) => [profile.videoPath, profile.pendingVideoPath]));
    const inDraft = new Map(drafts.map((draft) => [draft.videoPath, draft.updatedAt]));
    const free = videos.filter((video) => !used.has(video.path)).sort((a, b) => b.sentAt.getTime() - a.sentAt.getTime());
    return {
      loose: free.filter((video) => !inDraft.has(video.path)),
      drafts: free.flatMap((video) => { const changedAt = inDraft.get(video.path); return changedAt ? [{ ...video, changedAt }] : []; }),
    };
  } catch (error) {
    console.error("[admin] could not list the videos:", error);
    return "The videos could not be read. Please try again later.";
  }
}

// Video files in the private store that no application uses. Nothing is deleted by itself.
export default async function LooseVideosPage() {
  // Permission check: other people see the normal "not found" page.
  await requireAdmin();
  const found = await findVideos();
  const { loose, drafts } = typeof found === "string" ? { loose: [], drafts: [] } : found;
  const people = await prisma.user.findMany({ where: { id: { in: [...new Set([...loose, ...drafts].map((video) => video.userId))] } }, select: { id: true, name: true, email: true } });
  const byId = new Map(people.map((person) => [person.id, person]));
  const now = new Date().getTime();
  const daysAgo = (date: Date) => Math.max(0, Math.floor((now - date.getTime()) / DAY));

  // One video with its owner, the date, how many days ago, and the Delete button.
  function card(video: StoredVideo, line: Label, draft: boolean) {
    const person = byId.get(video.userId);
    return (
      <article key={video.path} className="card form-stack">
        {person ? <strong>{person.name}</strong> : <Bi label={{ py: "Zhège zhànghào yǐ shānchú", en: "This account was deleted" }} reportable={false} />}
        <p className="admin-report-meta">{person ? `${person.email} · ` : ""}{video.megabytes} MB</p>
        <Bi label={fullDateLabel(video.sentAt)} reportable={false} />
        <Help label={line} />
        <LooseVideo path={video.path} draft={draft} />
      </article>
    );
  }

  return (
    <section className="teacher-applications" aria-labelledby="videos-title">
      <PageHeader id="videos-title" title={{ py: "Duōyú de shìpín", en: "Loose videos" }} help={{ py: "Kàn hé shānchú méiyǒu shēnqǐng yòng de shìpín", en: "Videos no application uses. Delete them to save space." }} back="/admin" />
      {typeof found === "string" ? <ErrorBox message={found} /> : (
        <>
          <h2 className="part-title"><Bi label={{ py: "Méi xiěwán de biǎo lǐ de shìpín", en: "Videos in unfinished forms" }} reportable={false} /></h2>
          <Help label={{ py: "Zhèxiē rén kěnéng hái zài tiánxiě", en: "These people may still be working on the form." }} />
          {drafts.length === 0 && <div className="card teacher-empty"><Bi label={{ py: "Méiyǒu shìpín", en: "No videos in unfinished forms." }} reportable={false} /></div>}
          {drafts.map((video) => card(video, { py: `Biǎo ${daysAgo(video.changedAt)} tiān méi gǎi`, en: `The form was last changed ${daysAgo(video.changedAt)} days ago` }, true))}

          <h2 className="part-title"><Bi label={{ py: "Méiyǒu rén yòng de shìpín", en: "Videos nobody uses" }} reportable={false} /></h2>
          <Help label={{ py: "Kěyǐ shānchú", en: "No form and no application uses them." }} />
          {loose.length === 0 && <div className="card teacher-empty"><Bi label={{ py: "Méiyǒu duōyú de shìpín", en: "No loose videos." }} reportable={false} /></div>}
          {loose.map((video) => card(video, { py: `${daysAgo(video.sentAt)} tiān qián fāsòng`, en: `Sent ${daysAgo(video.sentAt)} days ago` }, false))}
        </>
      )}
    </section>
  );
}
