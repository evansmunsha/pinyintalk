import Link from "next/link";
import { Bi } from "@/components/Bi";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { LikeButton, LikeCount } from "@/components/LikeButton";
import { PinyinText } from "@/components/PinyinText";
import { UserProfileLink } from "@/components/UserProfileLink";
import { VideoMenu } from "@/components/TeachingVideoActions";
import { VideoPreview } from "@/components/VideoPreview";
import { personKind } from "@/lib/person-kind";
import type { VideoCardItem } from "@/lib/teaching-video-rules";

// One teaching video between the posts of the Community. A tap on the picture or the title opens the video.
// A tap on the teacher opens the profile.
export function CommunityVideoCard({ card, teacher, mine, liked }: {
  card: VideoCardItem;
  teacher: { id: string; name: string; profileImageUrl: string | null; role: string; nativeSpeaker: boolean };
  /** True for the teacher's own video. */
  mine: boolean;
  liked: boolean;
}) {
  return (
    <article className="post-card kind-glow" data-kind={personKind(teacher.role, teacher.nativeSpeaker)} id={`video-${card.id}`}>
      <div className="post-card-body">
        <div className="post-card-head">
          <div className="post-card-author">
            <UserProfileLink userId={teacher.id} name={teacher.name} imageUrl={teacher.profileImageUrl} />
            <CommunityRoleBadge role={teacher.role} nativeSpeaker={teacher.nativeSpeaker} single reportable={false} />
            <span className="post-card-time"><Bi label={card.time} reportable={false} /></span>
          </div>
          {!mine && <VideoMenu videoId={card.id} />}
        </div>
        <Link href={`/community/videos/${card.id}`} prefetch={false} className="video-wide" aria-label={`Watch: ${card.title}`}>
          <VideoPreview id={card.id} thumb={card.thumb} length={card.length} play={card.play} />
          <strong className="break-words"><PinyinText text={card.title} /></strong>
        </Link>
      </div>
      <div className="post-card-actions">
        {mine ? <LikeCount kind="video" id={card.id} count={card.likes} /> : <LikeButton kind="video" id={card.id} likes={{ count: card.likes, mine: liked }} />}
      </div>
    </article>
  );
}
