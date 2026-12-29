import Link from "next/link";
import { Heart, Play } from "lucide-react";
import { Bi } from "@/components/Bi";
import { PinyinText } from "@/components/PinyinText";
import { timeAgoLabel } from "@/lib/dates";
import { clock } from "@/lib/teaching-video-rules";
import type { Label } from "@/lib/ui-text";

export type VideoCardItem = { id: string; title: string; length: string; time: Label; likes: number; hidden: boolean; /** Shown in Find a teacher, not on the teacher's own profile. */ teacher?: string };

// Puts a video from the database into the card.
export function toVideoCard(video: { id: string; title: string; seconds: number; createdAt: Date; hidden: boolean; teacher: { name: string }; _count: { likes: number } }, withTeacher = false): VideoCardItem {
  return { id: video.id, title: video.title, length: clock(video.seconds), time: timeAgoLabel(video.createdAt), likes: video._count.likes, hidden: video.hidden, teacher: withTeacher ? video.teacher.name : undefined };
}

// One teaching video in a list. The whole card opens the page of the video.
export function VideoCard({ video }: { video: VideoCardItem }) {
  return (
    <Link href={`/community/videos/${video.id}`} prefetch={false} className="card video-card">
      <span className="video-card-play"><Play size={24} aria-hidden="true" /><small>{video.length}</small></span>
      <span className="video-card-words">
        <strong><PinyinText text={video.title} /></strong>
        {video.teacher && <span>{video.teacher}</span>}
        {video.hidden && <Bi label={{ py: "Yǐ yǐncáng", en: "Hidden by the admin" }} reportable={false} />}
        <span className="video-card-foot"><Bi label={video.time} reportable={false} />{video.likes > 0 && <span className="video-card-likes"><Heart size={14} aria-label="Likes" />{video.likes}</span>}</span>
      </span>
    </Link>
  );
}
