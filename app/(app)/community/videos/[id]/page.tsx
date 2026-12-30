import { notFound } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { BlockedButton } from "@/components/BlockedButton";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { FollowButton } from "@/components/FollowButton";
import { LikeButton, LikeCount } from "@/components/LikeButton";
import { LinkedText } from "@/components/LinkedText";
import { PinyinText } from "@/components/PinyinText";
import { ShareButton } from "@/components/ShareButton";
import { ShowMoreText } from "@/components/ShowMoreText";
import { DeleteVideoButton, TeachingVideoPlayer, VideoMenu } from "@/components/TeachingVideoActions";
import { UserProfileLink } from "@/components/UserProfileLink";
import { VideoCard } from "@/components/VideoCard";
import { VideoComments } from "@/components/VideoComments";
import { adminUserId } from "@/lib/admin";
import { isSwitchOn } from "@/lib/app-settings";
import { getBlockedIds } from "@/lib/community-access";
import { fullDateLabel, timeAgoLabel } from "@/lib/dates";
import { followStates } from "@/lib/follow";
import prisma from "@/lib/prisma";
import { canReplyToPost } from "@/lib/reply-permission";
import { requireUserId } from "@/lib/session";
import { openableVideo, videoCards, videosOf } from "@/lib/teaching-videos";
import { loadVideoComments } from "@/lib/video-comments";
import { T } from "@/lib/ui-text";

// The page of one teaching video: the video, the title, the teacher with Follow and Like, Share and the three dots,
// one grey box with the time and the description, the comments, and more videos of the same teacher. Only for signed in people.
export default async function TeachingVideoPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const viewerId = await requireUserId();
  const video = await openableVideo((await params).id, viewerId);
  if (!video) notFound();
  const { teacher } = video;
  const mine = teacher.id === viewerId;
  // "View as a visitor" on the page My videos. Only the teacher can use it.
  const asVisitor = mine && (await searchParams).as === "visitor";
  const [liked, blockedList, follow, viewer, learnersCanReply, adminId, comments, all] = await Promise.all([
    prisma.teachingVideoLike.findUnique({ where: { videoId_userId: { videoId: video.id, userId: viewerId } }, select: { userId: true } }),
    getBlockedIds(viewerId),
    followStates(viewerId, [teacher.id]).then((states) => states.get(teacher.id) ?? "none"),
    prisma.user.findUnique({ where: { id: viewerId }, select: { role: true } }),
    isSwitchOn("learnersCanReply"),
    adminUserId(),
    loadVideoComments(viewerId, video.id),
    videosOf(teacher.id, viewerId, false),
  ]);
  const blockedIds = new Set(blockedList);
  const blocked = blockedIds.has(teacher.id);
  const [card, ...more] = await videoCards([video, ...all.filter((item) => item.id !== video.id).slice(0, 8)]);

  const ago = timeAgoLabel(video.createdAt);
  const postedOn = fullDateLabel(video.createdAt).en;

  return (
    <div className="video-page">
      <div className="video-page-main">
        <BackLink href="/community/teachers?view=videos" />
        {asVisitor && <div className="app-banner" role="status"><Bi label={video.hidden ? { py: "Guǎnlǐyuán yǐncáng le zhège shìpín", en: "The admin hid this video. Visitors cannot open it." } : { py: "Biérén kàndào de yèmiàn", en: "This is what a visitor sees." }} reportable={false} /></div>}
        <TeachingVideoPlayer videoId={video.id} thumb={card.thumb} />
        <h1><PinyinText text={video.title} /></h1>

        <div className="video-page-teacher">
          <div className="post-card-author">
            <UserProfileLink userId={teacher.id} name={teacher.name} imageUrl={teacher.profileImageUrl} size={44} />
            <CommunityRoleBadge role={teacher.role} nativeSpeaker={teacher.nativeSpeaker} single reportable={false} />
          </div>
          {asVisitor && <span className="button" aria-hidden="true"><Bi label={T.follow} reportable={false} /></span>}
          {!mine && (blocked ? <BlockedButton label={T.follow} /> : <FollowButton userId={teacher.id} initial={follow} />)}
          <span className="video-page-like">
            {mine ? <LikeCount kind="video" id={video.id} count={video._count.likes} /> : blocked ? <BlockedButton label={{ py: "Xǐhuan", en: "Like" }} /> : <LikeButton kind="video" id={video.id} likes={{ count: video._count.likes, mine: Boolean(liked) }} />}
          </span>
        </div>

        <div className="form-actions">
          <ShareButton path={`/community/videos/${video.id}`} title={video.title} />
          {!mine && <VideoMenu videoId={video.id} />}
          {mine && !asVisitor && <DeleteVideoButton videoId={video.id} goTo="/me/settings/teaching/videos" />}
        </div>

        {/* One grey box: when it was posted, and the words of the teacher when there are some. */}
        <div className="app-quote video-about">
          <Bi label={{ py: `${ago.py} fābù`, en: `Posted ${ago.en === "Just now" ? "just now" : ago.en.endsWith("ago") ? `${ago.en}, ${postedOn}` : postedOn}` }} align="start" reportable={false} />
          {video.description && <ShowMoreText long={video.description.length > 140 || video.description.split("\n").length > 3}><p className="teacher-bio"><LinkedText text={video.description} links /></p></ShowMoreText>}
        </div>

        <VideoComments videoId={video.id} comments={comments} viewerId={viewerId} teacherId={teacher.id} adminId={adminId} canWrite={canReplyToPost({ role: viewer?.role, isOwner: mine, learnersCanReply })} blocked={blocked} blockedIds={blockedIds} />
      </div>

      {more.length > 0 && (
        <aside className="video-page-more form-stack">
          <h2><Bi label={{ py: "Zhè wèi lǎoshī de gèng duō shìpín", en: "More videos of this teacher" }} reportable={false} /></h2>
          <div className="video-grid">{more.map((item) => <VideoCard key={item.id} video={item} />)}</div>
        </aside>
      )}
    </div>
  );
}
