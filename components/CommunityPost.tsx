import { Hash, Users } from "lucide-react";
import { AudioClip } from "@/components/AudioClip";
import { Bi } from "@/components/Bi";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { CommunityVoiceFeedback } from "@/components/CommunityVoiceFeedback";
import { Pinyin } from "@/components/Pinyin";
import { PinyinText } from "@/components/PinyinText";
import { PostMenu } from "@/components/PostMenu";
import { ReplyButton } from "@/components/ReplyButton";
import { UserProfileLink } from "@/components/UserProfileLink";
import { timeAgoLabel } from "@/lib/dates";
import { canReplyToPost } from "@/lib/reply-permission";
import { COMMUNITY_LEVEL_LABELS } from "@/lib/ui-text";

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
  responses: Array<{
    id: string;
    teacherName: string;
    teacherId: string | null;
    text: string;
    examplePinyin: string | null;
    voiceNoteUrl: string | null;
    createdAt: Date;
    teacher: Person | null;
  }>;
  voiceFeedback: Array<{ id: string; rating: string; comment: string | null; user: Person & { id: string } }>;
};

const VOICE_NOTE = { py: "Yǔyīn", en: "Voice note" };

// One community post: who, when, the words, the voice note, the replies and a short row of actions.
// Anything personal (follow, invite, message) belongs on the person's profile page, never here.
export function CommunityPost({ question, currentUserId, currentUserRole }: {
  question: CommunityPostData;
  currentUserId: string;
  currentUserRole: string | undefined;
}) {
  const isOwner = question.userId === currentUserId;
  const canReply = canReplyToPost({ role: currentUserRole, isOwner });

  return (
    <article className="post-card" id={`post-${question.id}`}>
      <div className="post-card-body">
        <div className="post-card-head">
          <div className="post-card-author">
            <UserProfileLink userId={question.userId} name={question.user.name} imageUrl={question.user.profileImageUrl} />
            <CommunityRoleBadge role={question.user.role} nativeSpeaker={question.user.nativeSpeaker} single reportable={false} />
            <time className="post-card-time" dateTime={question.createdAt.toISOString()}>
              <Bi label={timeAgoLabel(question.createdAt)} reportable={false} />
            </time>
          </div>
          <PostMenu contentType="question" contentId={question.id} questionId={question.id} text={question.text} meaning={question.meaning} owner={isOwner} />
        </div>

        <div className="post-chips">
          <span className="post-topic">
            <Hash size={14} aria-label="Topic" />
            <Bi label={COMMUNITY_LEVEL_LABELS[question.level] ?? COMMUNITY_LEVEL_LABELS.beginner} reportable={false} />
          </span>
          {question.group && <span className="post-topic"><Users size={14} aria-label="Group" />{question.group.name}</span>}
        </div>

        <div className="break-words">
          <Pinyin text={question.text} reportable={false} />
          {question.meaning && <p className="mt-1 text-sm text-stone-600"><PinyinText text={question.meaning} /></p>}
        </div>

        {question.voiceNoteUrl && <AudioClip src={`/api/community/audio/question/${question.id}`} label={VOICE_NOTE} />}

        {/* A teacher's own post is not waiting for a teacher. */}
        {question.responses.length === 0 && question.user.role !== "teacher" && (
          <Bi label={{ py: "Děngdài lǎoshī huífù", en: "Waiting for a teacher reply" }} reportable={false} />
        )}

        {question.responses.map((response) => (
          <div key={response.id} className="post-reply">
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
                owner={response.teacherId === currentUserId} />
            </div>
            {response.examplePinyin && <p className="break-words"><Pinyin text={response.examplePinyin} reportable={false} /></p>}
            <p className="break-words"><PinyinText text={response.text} /></p>
            {response.voiceNoteUrl && <AudioClip src={`/api/community/audio/response/${response.id}`} label={VOICE_NOTE} />}
          </div>
        ))}
      </div>

      {(canReply || question.voiceNoteUrl) && (
        <div className="post-card-actions">
          {canReply && <ReplyButton questionId={question.id} />}
          {question.voiceNoteUrl && (
            <CommunityVoiceFeedback questionId={question.id} votes={question.voiceFeedback} currentUserId={currentUserId} isOwner={isOwner} />
          )}
        </div>
      )}
    </article>
  );
}
