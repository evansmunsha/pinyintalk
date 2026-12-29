import Link from "next/link";
import { Heart } from "lucide-react";
import { Bi } from "@/components/Bi";
import { PinyinText } from "@/components/PinyinText";
import { VideoPreview } from "@/components/VideoPreview";
import type { VideoCardItem } from "@/lib/teaching-video-rules";

// One teaching video in a list: the picture, and under it the title, the time and the likes. The whole card opens the page of the video.
// "href" is only for the button "View as a visitor". Put the cards inside <div className="video-grid">.
// With "preview" the first seconds move without sound, if the admin's switch is on.
export function VideoCard({ video, href, preview = false }: { video: VideoCardItem; href?: string; preview?: boolean }) {
  return (
    <Link href={href ?? `/community/videos/${video.id}`} prefetch={false} className="video-card">
      <VideoPreview id={video.id} thumb={video.thumb} length={video.length} play={preview && video.play} />
      <span className="video-card-words">
        <strong><PinyinText text={video.title} /></strong>
        {video.teacher && <span>{video.teacher}</span>}
        {video.hidden && <Bi label={{ py: "Yǐ yǐncáng", en: "Hidden by the admin" }} reportable={false} />}
        <span className="video-card-foot"><Bi label={video.time} reportable={false} />{video.likes > 0 && <span className="video-card-likes"><Heart size={14} aria-label="Likes" />{video.likes}</span>}</span>
      </span>
    </Link>
  );
}
