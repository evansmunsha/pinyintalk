import Image from "next/image";
import Link from "next/link";
import { Heart, HeartHandshake, ListChecks, Pin, Reply, Users } from "lucide-react";
import { AudioClip } from "@/components/AudioClip";
import { Bi } from "@/components/Bi";
import { BlockedButton } from "@/components/BlockedButton";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { CommunityVoiceFeedback } from "@/components/CommunityVoiceFeedback";
import { GroupCard } from "@/components/GroupCard";
import { GroupCover } from "@/components/GroupCover";
import { QuizBox } from "@/components/QuizBox";
import { FollowWords } from "@/components/FollowWords";
import { LikeButton, LikeCount } from "@/components/LikeButton";
import { LinkedText } from "@/components/LinkedText";
import { Pinyin } from "@/components/Pinyin";
import { PlanBadge } from "@/components/Plans";
import { PostMenu } from "@/components/PostMenu";
import { ReplyButton } from "@/components/ReplyButton";
import { ReplyQuote } from "@/components/ReplyQuote";
import { UserProfileLink } from "@/components/UserProfileLink";
import { timeAgoLabel } from "@/lib/dates";
import { countHelpers, helpLine } from "@/lib/help-line";
import type { GroupCardData } from "@/lib/group-cards";
import type { PostPicture } from "@/lib/post-extra";
import type { QuizView } from "@/lib/quiz-rules";
import { GROUP, QUIZ } from "@/lib/ui-text";
import type { PaidPlan } from "@/lib/plans";
import { personKind } from "@/lib/person-kind";
import { canReplyToPost } from "@/lib/reply-permission";
import { quoteWords, replyAnchor, type Quote } from "@/lib/reply-quote";
import { mayShareLinks } from "@/lib/link-permission";
import { splitLinks } from "@/lib/links";
import { postTopic } from "@/lib/post-topic";

type Person = { name: string; profileImageUrl: string | null; role: string; nativeSpeaker: boolean };

type CommunityPostData = {
  id: string;
  userId: string;
  text: string;
  meaning: string | null;
  level: string;
  voiceNoteUrl: string | null;
  createdAt: Date;
  user: Person;
  group: { name: string } | null;
  quiz: QuizView | null;
  picture: PostPicture | null;
  /** True for the post that stays at the top of its group. */
  pinned: boolean;
  /** Only for a quiz outside of its group: the card of that group. */
  groupCard: GroupCardData | null;
  /** True when this person is not in the group of the quiz. They can answer it, and nothing else. */
  outsider: boolean;
  responses: Array<{
    id: string;
    teacherName: string;
    teacherId: string | null;
    text: string;
    examplePinyin: string | null;
    voiceNoteUrl: string | null;
    createdAt: Date;
    teacher: Person | null;
    /** Only on a reply to another reply: the message it answers. */
    replyTo: Quote | "deleted" | null;
    /** Null while likes on replies are not in the database yet. */
    likes: { count: number; mine: boolean } | null;
  }>;
  /** Null while likes are not in the database yet. */
  likes: { count: number; mine: boolean } | null;
  voiceFeedback: Array<{ id: string; rating: string; comment: string | null; user: Person & { id: string } }>;
};

const VOICE_NOTE = { py: "Yǔyīn", en: "Voice note" };
const LIKE = { py: "Xǐhuan", en: "Like" };
// Every post has its own page. Notifications open it too.
const postPage = (id: string) => `/community/posts/${id}`;

// One community post: who, when, the words, the voice note, the replies and a short row of actions.
// Anything personal (follow, invite, message) belongs on the person's profile page, never here.
export function CommunityPost({ question, currentUserId, currentUserRole, learnersCanReply, adminId, blockedIds, plan, canPin = false }: {
  question: CommunityPostData;
  currentUserId: string;
  currentUserRole: string | undefined;
  /** The admin's switch under Settings. */
  learnersCanReply: boolean;
  /** The admin's own account id, to know which words the admin wrote. */
  adminId: string | null;
  /** People with a block between them and the viewer (see lib/community-access.ts). */
  blockedIds: ReadonlySet<string>;
  /** The paid plan of the writer, for the small badge. Never given while plans are off. */
  plan?: PaidPlan;
  /** True for the teacher of the group, on the page of the group. */
  canPin?: boolean;
}) {
  const isOwner = question.userId === currentUserId;
  const canReply = !question.outsider && canReplyToPost({ role: currentUserRole, isOwner, learnersCanReply });
  const topic = postTopic(question.level, question.createdAt, question.user, question.group?.name);
  // A block does not hide the post. It only switches off what the two people could do with each other.
  const blocked = blockedIds.has(question.userId);
  // Only the owner sees how many people helped.
  const help = isOwner ? helpLine(countHelpers(question.userId, question.responses), question.voiceFeedback.length) : null;
  const ownerLinks = mayShareLinks({ role: question.user.role, isAdmin: question.userId === adminId });
  const waiting = !question.quiz && !question.picture && question.user.role !== "teacher" && !question.responses.some((response) => (response.teacher?.role ?? "teacher") === "teacher");

  return (
    <article className="post-card kind-glow" data-kind={personKind(question.user.role, question.user.nativeSpeaker)} id={`post-${question.id}`}>
      <div className="post-card-body">
        <div className="post-card-head">
          <div className="post-card-author">
            <UserProfileLink userId={question.userId} name={question.user.name} imageUrl={question.user.profileImageUrl} />
            <CommunityRoleBadge role={question.user.role} nativeSpeaker={question.user.nativeSpeaker} single reportable={false} />
            {plan && <PlanBadge plan={plan} />}
            {/* A tap on the time opens the page of this post. */}
            <Link href={postPage(question.id)} prefetch={false} aria-label={`Open this post, ${timeAgoLabel(question.createdAt).en}`}>
              <time className="post-card-time" dateTime={question.createdAt.toISOString()}>
                <Bi label={timeAgoLabel(question.createdAt)} reportable={false} />
              </time>
            </Link>
          </div>
          <PostMenu contentType="question" contentId={question.id} questionId={question.id} text={question.text} meaning={question.meaning} owner={isOwner} blocked={blocked} pinned={canPin ? question.pinned : null} />
        </div>

        {/* Topics are switched off for now. The switch and the rule are in lib/post-topic.ts. */}
        {(topic || question.group || question.pinned) && (
          <div className="post-chips">
            {topic && <span className="topic-line"><Bi label={topic} reportable={false} /></span>}
            {question.pinned && !question.groupCard && <span className="post-topic"><Pin size={14} aria-hidden="true" /><Bi label={GROUP.pinned} reportable={false} /></span>}
            {question.quiz && <span className="post-topic"><ListChecks size={14} aria-hidden="true" /><Bi label={QUIZ.name} reportable={false} /></span>}
            {question.groupCard
              ? <Link href={`/community/groups/${question.groupCard.id}`} prefetch={false} className="post-group"><GroupCover name={question.groupCard.name} cover={question.groupCard.cover} shape="piece" /><span>{question.groupCard.name}</span></Link>
              : question.group && <span className="post-topic"><Users size={14} aria-label="Group" />{question.group.name}</span>}
          </div>
        )}

        <div className="break-words">
          <MainWords text={question.text} links={ownerLinks} follow={question.voiceNoteUrl ? `post:${question.id}` : undefined} />
          {question.meaning && <p className="mt-1 text-help text-stone-600"><LinkedText text={question.meaning} links={ownerLinks} /></p>}
        </div>

        {question.picture && <Image src={question.picture.url} alt={question.picture.alt || question.meaning || question.text} width={question.picture.width} height={question.picture.height} unoptimized className="post-picture" />}

        {question.quiz && (
          <QuizBox questionId={question.id} quiz={question.quiz}>
            {question.groupCard && (
              <>
                <Bi label={GROUP.fromGroup} />
                <GroupCard group={question.groupCard} invite />
              </>
            )}
          </QuizBox>
        )}

        {question.voiceNoteUrl && <AudioClip src={`/api/community/audio/question/${question.id}`} label={VOICE_NOTE} follow={`post:${question.id}`} />}

        {/* Shown until a teacher answers. A teacher's own post is not waiting for a teacher. */}
        {waiting && (
          <Bi label={{ py: "Děngdài lǎoshī huífù", en: "Waiting for a teacher reply" }} />
        )}

        {help && <p className="post-help"><HeartHandshake size={18} aria-hidden="true" /><Bi label={help} /></p>}

        {/* All replies are in one flat list, oldest first. A reply to another reply shows a small quote of it. */}
        {question.responses.length > 0 && <div className="reply-list">{question.responses.map((response) => {
          const personBlocked = response.teacherId !== null && blockedIds.has(response.teacherId);
          const links = mayShareLinks({ role: response.teacher?.role, isAdmin: response.teacherId !== null && response.teacherId === adminId });
          return (
          <div key={response.id} id={replyAnchor(response.id)} tabIndex={-1} className="post-reply kind-glow" data-kind={personKind(response.teacher?.role ?? "teacher", response.teacher?.nativeSpeaker ?? false)}>
            <div className="post-card-head">
              <div className="post-card-author">
                {response.teacherId
                  ? <UserProfileLink userId={response.teacherId} name={response.teacher?.name ?? response.teacherName} imageUrl={response.teacher?.profileImageUrl ?? null} size={28} />
                  : <span className="font-medium">{response.teacherName}</span>}
                <CommunityRoleBadge role={response.teacher?.role ?? "teacher"} nativeSpeaker={response.teacher?.nativeSpeaker ?? false} single reportable={false} />
                {response.teacherId === question.userId && (
                  <span className="post-topic"><Bi label={{ py: "Fātiě rén", en: "Post owner" }} reportable={false} /></span>
                )}
                <time className="post-card-time" dateTime={response.createdAt.toISOString()}>
                  <Bi label={timeAgoLabel(response.createdAt)} reportable={false} />
                </time>
              </div>
              <PostMenu contentType="response" contentId={response.id} questionId={question.id}
                text={response.examplePinyin ?? response.text} meaning={response.examplePinyin ? response.text : null}
                owner={response.teacherId === currentUserId} blocked={personBlocked} />
            </div>
            {response.replyTo && <ReplyQuote quote={response.replyTo} />}
            {response.examplePinyin && <p className="break-words"><MainWords text={response.examplePinyin} links={links} follow={response.voiceNoteUrl ? `reply:${response.id}` : undefined} /></p>}
            <p className="break-words"><LinkedText text={response.text} links={links} /></p>
            {response.voiceNoteUrl && <AudioClip src={`/api/community/audio/response/${response.id}`} label={VOICE_NOTE} follow={`reply:${response.id}`} />}
            <div className="form-actions">
              {canReply && (blocked || personBlocked
                ? <BlockedButton label={{ py: "Huífù", en: "Reply" }} icon={<Reply size={16} aria-hidden="true" />} />
                : <ReplyButton questionId={question.id} to={{ id: response.id, name: response.teacher?.name ?? response.teacherName, text: quoteWords(response.examplePinyin || response.text) }} />)}
              {response.likes && (response.teacherId === currentUserId
                ? <LikeCount kind="reply" id={response.id} count={response.likes.count} />
                : personBlocked
                  ? <BlockedButton label={LIKE} icon={<Heart size={16} aria-hidden="true" />} />
                  : <LikeButton kind="reply" id={response.id} likes={response.likes} />)}
            </div>
          </div>
          );
        })}</div>}
      </div>

      {(canReply || question.voiceNoteUrl || question.likes) && (
        <div className="post-card-actions">
          {canReply && (blocked ? <BlockedButton label={{ py: "Huífù", en: "Reply" }} icon={<Reply size={16} aria-hidden="true" />} /> : <ReplyButton questionId={question.id} />)}
          {/* The owner cannot like their own post. Other people see only the number. The owner can open the list of names. */}
          {question.likes && (isOwner
            ? <LikeCount kind="post" id={question.id} count={question.likes.count} />
            : blocked
              ? <BlockedButton label={LIKE} icon={<Heart size={16} aria-hidden="true" />} />
              : <LikeButton id={question.id} likes={question.likes} />)}
          {question.voiceNoteUrl && (
            <CommunityVoiceFeedback questionId={question.id} votes={question.voiceFeedback} currentUserId={currentUserId} isOwner={isOwner} blocked={blocked} />
          )}
        </div>
      )}
    </article>
  );
}

// The main pinyin line of a post or reply. Links inside it work only for teachers and the admin.
// With a voice note the words are followed while it plays, when they are pinyin.
function MainWords({ text, links, follow }: { text: string; links: boolean; follow?: string }) {
  if (links && splitLinks(text).some((part) => part.href)) return <LinkedText text={text} links />;
  if (follow) return <FollowWords id={follow}><Pinyin text={text} reportable={false} words /></FollowWords>;
  return <Pinyin text={text} reportable={false} />;
}
