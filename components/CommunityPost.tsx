import { AudioClip } from "@/components/AudioClip";
import { Bi } from "@/components/Bi";
import { CommunityQuestionReport } from "@/components/CommunityQuestionReport";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { CommunityVoiceFeedback } from "@/components/CommunityVoiceFeedback";
import { Pinyin } from "@/components/Pinyin";
import { PinyinText } from "@/components/PinyinText";
import { PrivateChatInviteButton } from "@/components/PrivateChatInviteButton";
import { TeacherReplyForm } from "@/components/TeacherReplyForm";
import { UserProfileLink } from "@/components/UserProfileLink";
import type { PrivateChatStatus } from "@/lib/community-access";
import { COMMUNITY_LEVEL_LABELS } from "@/lib/ui-text";

type CommunityPostData = {
  id: string;
  userId: string;
  text: string;
  meaning: string | null;
  level: string;
  voiceNoteUrl: string | null;
  groupId: string | null;
  createdAt: Date;
  user: { name: string; profileImageUrl: string | null; role: string; nativeSpeaker: boolean };
  group: { name: string } | null;
  responses: Array<{
    id: string;
    teacherName: string;
    teacherId: string | null;
    text: string;
    examplePinyin: string | null;
    voiceNoteUrl: string | null;
    teacher: { name: string; profileImageUrl: string | null; role: string; nativeSpeaker: boolean } | null;
  }>;
  voiceFeedback: Array<{
    id: string;
    rating: string;
    comment: string | null;
    user: { id: string; name: string; profileImageUrl: string | null; role: string; nativeSpeaker: boolean };
  }>;
};

export function CommunityPost({
  question,
  currentUserId,
  canReply,
  chatStatuses,
}: {
  question: CommunityPostData;
  currentUserId: string;
  canReply: boolean;
  chatStatuses: Record<string, PrivateChatStatus>;
}) {
  return (
    <article
      className="space-y-3 overflow-hidden"
      style={{
        border: "1px solid var(--post-border)",
        borderRadius: "8px",
      }}
    >
      {/* ── Post content — grey background ── */}
      <div
        className="space-y-3 p-4"
        style={{ background: "var(--post-bg)" }}
      >
        {/* Author row */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-stone-600">
          <div className="flex flex-wrap items-center gap-2">
            <UserProfileLink userId={question.userId} name={question.user.name} imageUrl={question.user.profileImageUrl} size={36} nameClassName="text-stone-800" />
            <CommunityRoleBadge role={question.user.role} nativeSpeaker={question.user.nativeSpeaker} />
            {question.userId !== currentUserId && <PrivateChatInviteButton userId={question.userId} initialStatus={chatStatuses[question.userId] ?? null} />}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {question.group && <span className="bg-teal-50 px-3 py-1" style={{ borderRadius: "8px" }}><Bi label={{ py: question.group.name, en: "Group post" }} /></span>}
            <span className="bg-stone-100 px-3 py-1" style={{ borderRadius: "8px" }}><Bi label={COMMUNITY_LEVEL_LABELS[question.level] ?? COMMUNITY_LEVEL_LABELS.beginner} /></span>
          </div>
        </div>

        {/* Post text */}
        <div>
          <p className="break-words text-xl font-semibold"><Pinyin text={question.text} /></p>
          {question.meaning && <p className="mt-1 break-words text-sm text-stone-600"><PinyinText text={question.meaning} /></p>}
        </div>

        {/* Voice note */}
        {question.voiceNoteUrl && <AudioClip src={`/api/community/audio/question/${question.id}`} label={{ py: "xuéshēng lùyīn", en: "Learner voice note" }} />}

        {/* Replies */}
        {question.responses.length === 0 ? (
          <p className="text-stone-500"><Bi label={{ py: "děngdài lǎoshī huídá", en: "Waiting for a teacher reply" }} align="start" /></p>
        ) : (
          question.responses.map((response) => {
            const isTeacher = (response.teacher?.role ?? "teacher") === "teacher";
            return (
              <div
                key={response.id}
                className="space-y-2 p-3"
                style={{
                  background: "var(--post-bg)",
                  border: `1px solid ${isTeacher ? "var(--green)" : "var(--post-border)"}`,
                  borderLeft: `3px solid ${isTeacher ? "var(--green)" : "var(--line)"}`,
                  borderRadius: "8px",
                  marginLeft: "1rem",
                }}
              >
                <div className="flex flex-wrap items-center gap-2">
                  {response.teacherId ? (
                    <UserProfileLink
                      userId={response.teacherId}
                      name={response.teacher?.name ?? response.teacherName}
                      imageUrl={response.teacher?.profileImageUrl ?? null}
                      size={36}
                    />
                  ) : (
                    <span className="flex items-center gap-2">
                      <span className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-100 font-semibold text-teal-800" aria-hidden>
                        {(response.teacher?.name ?? response.teacherName).trim().charAt(0).toUpperCase() || "?"}
                      </span>
                      <span className="font-medium">{response.teacher?.name ?? response.teacherName}</span>
                    </span>
                  )}
                  <CommunityRoleBadge role={response.teacher?.role ?? "teacher"} nativeSpeaker={response.teacher?.nativeSpeaker ?? false} />
                  {response.teacherId && response.teacherId !== currentUserId && <PrivateChatInviteButton userId={response.teacherId} initialStatus={chatStatuses[response.teacherId] ?? null} />}
                </div>
                <p className="break-words"><PinyinText text={response.text} /></p>
                {response.examplePinyin && <p className="break-words text-xl font-semibold"><Pinyin text={response.examplePinyin} /></p>}
                {response.voiceNoteUrl && <AudioClip src={`/api/community/audio/response/${response.id}`} label={{ py: "lǎoshī lùyīn", en: "Teacher voice note" }} />}
              </div>
            );
          })
        )}
      </div>

      {/* ── Action buttons — card background (no grey) ── */}
      {(question.voiceNoteUrl || canReply) && (
        <div className="space-y-3 px-4 pb-4">
          {question.voiceNoteUrl && (
            <CommunityVoiceFeedback
              questionId={question.id}
              votes={question.voiceFeedback}
              currentUserId={currentUserId}
              isOwner={question.userId === currentUserId}
            />
          )}
          {canReply && <TeacherReplyForm questionId={question.id} />}
        </div>
      )}

      {/* Report button always outside grey area */}
      <div className="px-4 pb-3">
        <CommunityQuestionReport questionId={question.id} />
      </div>
    </article>
  );
}
