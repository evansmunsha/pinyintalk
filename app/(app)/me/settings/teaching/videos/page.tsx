import { notFound } from "next/navigation";
import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
import { TeachingVideoForm } from "@/components/TeachingVideoForm";
import { DeleteVideoButton } from "@/components/TeachingVideoActions";
import { toVideoCard, VideoCard } from "@/components/VideoCard";
import { requireUserId } from "@/lib/session";
import { mayPostVideos, postingProblem, videosOf } from "@/lib/teaching-videos";

// My teaching videos: post a new one, and see or delete the old ones. Only for the admin and teachers the admin allowed.
export default async function MyVideosPage() {
  const userId = await requireUserId();
  if (!(await mayPostVideos(userId))) notFound();
  const [videos, problem] = await Promise.all([videosOf(userId, true), postingProblem(userId)]);
  return (
    <section className="stack-page">
      <PageHeader back="/me/settings/teaching" title={{ py: "Wǒ de shìpín", en: "My videos" }} help={{ py: "Suǒyǒu dēnglù de rén dōu kěyǐ kàn", en: "Short lessons that everybody in the app can watch." }} />
      {problem
        ? <div className="card" role="status"><Bi label={{ py: "Xiànzài bù néng fā xīn shìpín", en: problem }} reportable={false} /></div>
        : <TeachingVideoForm userId={userId} />}
      <h2><Bi label={{ py: "Yǐ fābiǎo de shìpín", en: "Posted videos" }} reportable={false} /></h2>
      {videos.length === 0 && <div className="card"><Help label={{ py: "Nǐ hái méiyǒu shìpín", en: "You have no videos yet. Post your first one above." }} /></div>}
      {videos.map((video) => (
        <div key={video.id} className="form-stack video-own">
          <VideoCard video={toVideoCard(video)} />
          <DeleteVideoButton videoId={video.id} />
        </div>
      ))}
    </section>
  );
}
