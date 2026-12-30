import { Reply } from "lucide-react";
import { Bi } from "@/components/Bi";
import { BlockedButton } from "@/components/BlockedButton";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { Help } from "@/components/Help";
import { LikeButton, LikeCount } from "@/components/LikeButton";
import { LinkedText } from "@/components/LinkedText";
import { MoreAnswers } from "@/components/MoreAnswers";
import { ReplyButton } from "@/components/ReplyButton";
import { ReplyQuote } from "@/components/ReplyQuote";
import { UserProfileLink } from "@/components/UserProfileLink";
import { VideoCommentMenu } from "@/components/VideoCommentMenu";
import { timeAgoLabel } from "@/lib/dates";
import { mayShareLinks } from "@/lib/link-permission";
import { personKind } from "@/lib/person-kind";
import { quoteWords, replyAnchor } from "@/lib/reply-quote";
import type { loadVideoComments, VideoComment } from "@/lib/video-comments";

// The comments under a teaching video, each with its answers in one flat list. An answer to another answer has a small quote.
// They look and work like the replies in the Community:
// the same popup to write, the same blocks and limits, and the same three dots.
export function VideoComments({ videoId, comments, viewerId, teacherId, adminId, canWrite, blocked, blockedIds }: {
  videoId: string;
  /** Null before the database push. */
  comments: Awaited<ReturnType<typeof loadVideoComments>>;
  viewerId: string;
  teacherId: string;
  adminId: string | null;
  /** The admin's switch for replies, see lib/reply-permission.ts. */
  canWrite: boolean;
  /** A block between the viewer and the teacher. */
  blocked: boolean;
  blockedIds: ReadonlySet<string>;
}) {
  const total = comments?.reduce((sum, comment) => sum + 1 + comment.answers.length, 0) ?? 0;

  // One comment or answer.
  const line = (comment: VideoComment) => {
    const mine = comment.author.id === viewerId;
    const personBlocked = blocked || blockedIds.has(comment.author.id);
    return (
      <>
        <div className="post-card-head">
          <div className="post-card-author">
            <UserProfileLink userId={comment.author.id} name={comment.author.name} imageUrl={comment.author.profileImageUrl} size={32} />
            <CommunityRoleBadge role={comment.author.role} nativeSpeaker={comment.author.nativeSpeaker} single reportable={false} />
            <time className="post-card-time" dateTime={comment.createdAt.toISOString()}><Bi label={timeAgoLabel(comment.createdAt)} reportable={false} /></time>
          </div>
          <VideoCommentMenu commentId={comment.id} mine={mine} canDelete={mine || teacherId === viewerId || adminId === viewerId} />
        </div>
        {comment.replyTo && <ReplyQuote quote={comment.replyTo} />}
        <p className="break-words"><LinkedText text={comment.text} links={mayShareLinks({ role: comment.author.role, isAdmin: comment.author.id === adminId })} /></p>
        <div className="form-actions">
          {canWrite && (personBlocked ? <BlockedButton label={{ py: "Huífù", en: "Reply" }} icon={<Reply size={16} aria-hidden="true" />} /> : <ReplyButton videoId={videoId} to={{ id: comment.id, name: comment.author.name, text: quoteWords(comment.text) }} />)}
          {mine ? <LikeCount kind="comment" id={comment.id} count={comment.likes.count} /> : personBlocked ? <BlockedButton label={{ py: "Xǐhuan", en: "Like" }} /> : <LikeButton kind="comment" id={comment.id} likes={comment.likes} />}
        </div>
      </>
    );
  };

  return (
    <section className="form-stack" id="comments">
      <h2><Bi label={{ py: "Pínglùn", en: total ? `Comments (${total})` : "Comments" }} reportable={false} /></h2>
      {!comments && <Help label={{ py: "Pínglùn hái méi kāifàng", en: "Comments are not switched on yet." }} />}
      {comments && (canWrite
        ? blocked ? <BlockedButton label={{ py: "Xiě pínglùn", en: "Write a comment" }} /> : <div><ReplyButton videoId={videoId} /></div>
        : <Help label={{ py: "Xiànzài zhǐyǒu lǎoshī kěyǐ xiě", en: "Only teachers can write here now." }} />)}
      {comments?.length === 0 && <Help label={{ py: "Hái méiyǒu pínglùn", en: "No comments yet." }} />}
      {comments?.map((comment) => (
        <article key={comment.id} className="post-card kind-glow" data-kind={personKind(comment.author.role, comment.author.nativeSpeaker)}>
          <div className="post-card-body">
            {line(comment)}
            {comment.answers.length > 0 && (
              <MoreAnswers count={comment.answers.length}>
                <div className="reply-list">
                  {comment.answers.map((answer) => <div key={answer.id} id={replyAnchor(answer.id)} tabIndex={-1} className="post-reply kind-glow" data-kind={personKind(answer.author.role, answer.author.nativeSpeaker)}>{line(answer)}</div>)}
                </div>
              </MoreAnswers>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}
