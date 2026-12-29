import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
import { TeachingVideoForm } from "@/components/TeachingVideoForm";
import { ChangeThumbnailButton, CommunitySwitch, DeleteVideoButton } from "@/components/TeachingVideoActions";
import { VideoCard } from "@/components/VideoCard";
import { requireUserId } from "@/lib/session";
import { mayPostVideos, NO_EXTRA, postingProblem, videoCards, videoExtras, videosOf } from "@/lib/teaching-videos";
import type { Label } from "@/lib/ui-text";

// My videos: post a new one, see where people find each video, and change or delete it.
// Only for the admin and teachers the admin allowed.
export default async function MyVideosPage() {
  const userId = await requireUserId();
  if (!(await mayPostVideos(userId))) notFound();
  const [videos, problem] = await Promise.all([videosOf(userId, userId, true), postingProblem(userId)]);
  const [cards, extras] = await Promise.all([videoCards(videos), videoExtras(videos.map((video) => video.id))]);

  // Where learners find this video.
  function place(video: (typeof videos)[number]): Label {
    const extra = extras?.get(video.id) ?? NO_EXTRA;
    if (video.hidden) return { py: "Guǎnlǐyuán yǐncáng le, méiyǒu rén kàndào", en: "Hidden by the admin. Nobody can see it." };
    if (!extras || !extra.inCommunity) return { py: "Zài nǐ de zīliào shàng", en: "On your profile" };
    if (extra.hiddenFromCommunity) return { py: "Zài nǐ de zīliào shàng, bú zài shèqū", en: "On your profile. The admin took it out of Community." };
    return { py: "Zài shèqū, yě zài nǐ de zīliào shàng", en: "In Community and on your profile" };
  }

  return (
    <section className="stack-page">
      <PageHeader back="/me/settings/teaching" title={{ py: "Wǒ de shìpín", en: "My videos" }} help={{ py: "Suǒyǒu dēnglù de rén dōu kěyǐ kàn", en: "Short lessons that everybody in the app can watch." }} />
      {problem
        ? <div className="card" role="status"><Bi label={{ py: "Xiànzài bù néng fā xīn shìpín", en: problem }} reportable={false} /></div>
        : <TeachingVideoForm userId={userId} />}
      <h2><Bi label={{ py: "Yǐ fābiǎo de shìpín", en: "Posted videos" }} reportable={false} /></h2>
      {videos.length === 0 && <div className="card"><Help label={{ py: "Nǐ hái méiyǒu shìpín", en: "You have no videos yet. Post your first one above." }} /></div>}
      {videos.map((video, index) => (
        <article key={video.id} className="card form-stack">
          <div className="video-grid video-grid--one"><VideoCard video={cards[index]} /></div>
          <Help label={place(video)} />
          {extras && <CommunitySwitch videoId={video.id} initial={(extras.get(video.id) ?? NO_EXTRA).inCommunity} />}
          <div className="form-actions">
            <Link href={`/community/videos/${video.id}?as=visitor`} className="button"><Eye size={16} aria-hidden="true" /><Bi label={{ py: "Xiàng biérén yíyàng kàn", en: "View as a visitor" }} reportable={false} /></Link>
            {extras && <ChangeThumbnailButton videoId={video.id} seconds={video.seconds} />}
            <DeleteVideoButton videoId={video.id} />
          </div>
        </article>
      ))}
    </section>
  );
}
