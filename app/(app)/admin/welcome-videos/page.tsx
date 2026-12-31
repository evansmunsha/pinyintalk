import { PageHeader } from "@/components/PageHeader";
import { WelcomeVideoRoom } from "@/components/WelcomeVideoAdmin";
import { requireAdmin } from "@/lib/admin-log";
import { NOT_READY } from "@/lib/new-tables";
import { clock } from "@/lib/teaching-video-rules";
import { videoToken } from "@/lib/video";
import { allWelcomeVideos } from "@/lib/welcome-videos";

// Short videos of the owner for eight places of the app. Only the admin sees this page. All parts are in components/WelcomeVideoAdmin.tsx.
export default async function WelcomeVideosPage() {
  const adminId = await requireAdmin();
  const videos = await allWelcomeVideos();
  const store = Boolean(videoToken());
  return (
    <section className="stack-page" aria-labelledby="welcome-videos-title">
      <PageHeader id="welcome-videos-title" back="/admin" title={{ py: "Huānyíng shìpín", en: "Welcome videos" }} help={{ py: "Yí gè dìfang, yí gè shìpín", en: "One video for each place. It plays only after a tap." }} />
      {!store && <p className="card">The video store is not connected. Please add VIDEO_READ_WRITE_TOKEN in Vercel.</p>}
      {store && videos === null && <p className="card">{NOT_READY}</p>}
      {store && videos && (
        <WelcomeVideoRoom
          adminId={adminId}
          videos={videos.map((video) => ({
            item: { id: video.id, title: { py: video.titlePy, en: video.titleEn }, length: clock(video.seconds), captions: Boolean(video.captions), thumb: video.thumbPath ? `/api/welcome-video/${video.id}/thumb` : null },
            place: video.place, bytes: video.bytes, shown: video.shown,
          }))}
        />
      )}
    </section>
  );
}
