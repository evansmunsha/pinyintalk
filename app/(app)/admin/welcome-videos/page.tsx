import { Bi } from "@/components/Bi";
import { PageHeader } from "@/components/PageHeader";
import { WelcomeVideoForm, WelcomeVideoTools } from "@/components/WelcomeVideoAdmin";
import { requireAdmin } from "@/lib/admin-log";
import { NOT_READY } from "@/lib/new-tables";
import { clock } from "@/lib/teaching-video-rules";
import { videoToken } from "@/lib/video";
import { WELCOME_PLACES, type WelcomePlace } from "@/lib/welcome-video-rules";
import { allWelcomeVideos } from "@/lib/welcome-videos";

const megabytes = (bytes: number) => (bytes / 1024 / 1024).toFixed(1);

// Videos of the owner for the first page and the Community. Only the admin sees this page.
export default async function WelcomeVideosPage() {
  const adminId = await requireAdmin();
  const videos = await allWelcomeVideos();
  const store = Boolean(videoToken());
  return (
    <section className="stack-page" aria-labelledby="welcome-videos-title">
      <PageHeader id="welcome-videos-title" back="/admin" title={{ py: "Huānyíng shìpín", en: "Welcome videos" }} help={{ py: "Zhǐyǒu dǎkāi de shìpín cái xiǎnshì", en: "Your own short videos. A video shows only when its switch is on, and plays only after a tap." }} />
      {!store && <p className="card">The video store is not connected. Please add VIDEO_READ_WRITE_TOKEN in Vercel.</p>}
      {store && videos === null && <p className="card">{NOT_READY}</p>}
      {store && videos && <WelcomeVideoForm adminId={adminId} />}
      {store && videos?.length === 0 && <p className="card"><Bi label={{ py: "Hái méiyǒu shìpín", en: "No videos yet." }} reportable={false} /></p>}
      {store && videos?.map((video) => (
        <article key={video.id} className="card form-stack">
          <h2><Bi label={{ py: video.titlePy, en: video.titleEn }} reportable={false} /></h2>
          <Bi label={WELCOME_PLACES[video.place as WelcomePlace] ?? WELCOME_PLACES.landing} reportable={false} />
          <p className={video.bytes > 15 * 1024 * 1024 ? "welcome-size welcome-size--big" : "welcome-size"}>{megabytes(video.bytes)} MB · {clock(video.seconds)} · {video.captions ? "with captions" : "no captions"}{video.bytes > 15 * 1024 * 1024 ? ". This is a big file for a phone." : ""}</p>
          <WelcomeVideoTools
            video={{ id: video.id, title: { py: video.titlePy, en: video.titleEn }, length: clock(video.seconds), captions: Boolean(video.captions), thumb: video.thumbPath ? `/api/welcome-video/${video.id}/thumb` : null }}
            shown={video.shown}
          />
        </article>
      ))}
    </section>
  );
}
