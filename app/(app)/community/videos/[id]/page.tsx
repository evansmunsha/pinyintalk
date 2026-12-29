import { notFound } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { BlockedButton } from "@/components/BlockedButton";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { FollowButton } from "@/components/FollowButton";
import { Help } from "@/components/Help";
import { LikeButton } from "@/components/LikeButton";
import { LinkedText } from "@/components/LinkedText";
import { PinyinText } from "@/components/PinyinText";
import { DeleteVideoButton, ReportVideoButton, TeachingVideoPlayer } from "@/components/TeachingVideoActions";
import { UserProfileLink } from "@/components/UserProfileLink";
import { hasBlockBetweenUsers } from "@/lib/community-access";
import { timeAgoLabel } from "@/lib/dates";
import { followStates } from "@/lib/follow";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { openableVideo } from "@/lib/teaching-videos";
import { T } from "@/lib/ui-text";

// One teaching video with its title, the teacher, Like, Follow and Report. Only for signed in people.
export default async function TeachingVideoPage({ params }: { params: Promise<{ id: string }> }) {
  const viewerId = await requireUserId();
  const video = await openableVideo((await params).id, viewerId);
  if (!video) notFound();
  const mine = video.teacher.id === viewerId;
  const [liked, blocked, follow] = await Promise.all([
    prisma.teachingVideoLike.findUnique({ where: { videoId_userId: { videoId: video.id, userId: viewerId } }, select: { userId: true } }),
    mine ? false : hasBlockBetweenUsers(viewerId, video.teacher.id),
    followStates(viewerId, [video.teacher.id]).then((states) => states.get(video.teacher.id) ?? "none"),
  ]);

  return (
    <section className="stack-page">
      <BackLink href="/community/teachers?view=videos" />
      <h1><PinyinText text={video.title} /></h1>
      {video.hidden && <div className="app-banner" role="status"><Bi label={{ py: "Guǎnlǐyuán yǐncáng le zhège shìpín", en: "The admin hid this video. Learners cannot see it." }} reportable={false} /></div>}
      <TeachingVideoPlayer videoId={video.id} />
      <article className="card form-stack">
        <div className="post-card-author">
          <UserProfileLink userId={video.teacher.id} name={video.teacher.name} imageUrl={video.teacher.profileImageUrl} size={44} />
          <CommunityRoleBadge role={video.teacher.role} nativeSpeaker={video.teacher.nativeSpeaker} single reportable={false} />
        </div>
        <Help label={timeAgoLabel(video.createdAt)} />
        {video.description && <p className="teacher-bio"><LinkedText text={video.description} links /></p>}
        <div className="form-actions">
          {mine
            ? <><Bi label={{ py: `${video._count.likes} gè rén xǐhuan`, en: `${video._count.likes} ${video._count.likes === 1 ? "like" : "likes"}` }} reportable={false} /><DeleteVideoButton videoId={video.id} goTo="/me/settings/teaching/videos" /></>
            : blocked
              ? <><BlockedButton label={{ py: "Xǐhuan", en: "Like" }} /><BlockedButton label={T.follow} /></>
              : <><LikeButton questionId={video.id} video likes={{ count: video._count.likes, mine: Boolean(liked) }} /><FollowButton userId={video.teacher.id} initial={follow} /></>}
          {!mine && <ReportVideoButton videoId={video.id} />}
        </div>
      </article>
    </section>
  );
}
