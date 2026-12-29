"use client";

import { useId, useState, useTransition } from "react";
import { unstable_rethrow, useRouter } from "next/navigation";
import { ThumbsUp } from "lucide-react";
import { submitCommunityVoiceFeedbackAction } from "@/app/actions/community-feedback";
import { Bi, ErrorBox } from "@/components/Bi";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { Dialog } from "@/components/Dialog";
import { PinyinText } from "@/components/PinyinText";
import { DialogButtons } from "@/components/DialogButtons";
import { ToneTextInput } from "@/components/ToneTextInput";
import { UserProfileLink } from "@/components/UserProfileLink";
import { showToast } from "@/lib/toast";
import { BLOCKED_NOTICE } from "@/lib/ui-text";

type Vote = {
  id: string;
  rating: string;
  comment: string | null;
  user: { id: string; name: string; profileImageUrl: string | null; role: string; nativeSpeaker: boolean };
};

const RATINGS = [
  { value: "sounds_native", py: "Tīng qǐlái hěn dìdao", en: "Sounds native" },
  { value: "almost_there", py: "Kuài yào shuō hǎo le", en: "Almost there" },
  { value: "needs_practice", py: "Xūyào zài liànxí", en: "Needs practice" },
] as const;

// The small feedback button on a post with a voice note.
// Its popup shows what others said and lets a person rate the recording once.
export function CommunityVoiceFeedback({ questionId, votes, currentUserId, isOwner, blocked = false }: {
  questionId: string;
  votes: Vote[];
  currentUserId: string;
  isOwner: boolean;
  /** A block between the viewer and the post owner: reading is fine, rating is not possible. */
  blocked?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState<(typeof RATINGS)[number]["value"] | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const commentId = useId();
  // The owner cannot rate their own voice, and each person rates once. The server checks both again.
  const mayRate = !isOwner && !votes.some((vote) => vote.user.id === currentUserId);
  const canRate = mayRate && !blocked;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!rating) return setError("Choose a rating first.");
    setError("");
    start(async () => {
      try {
        const result = await submitCommunityVoiceFeedbackAction({ questionId, rating, comment });
        if (!result.ok) return setError(result.error);
        setOpen(false);
        showToast({ type: "success", py: "Xièxie nǐ de fǎnkuì", en: "Thank you for your feedback" });
        router.refresh();
      } catch (error) {
        // Moving to another page is not a network problem.
        unstable_rethrow(error);
        setError("Network problem. Please try again.");
      }
    });
  }

  // Nothing to read and nothing to do: show no button.
  if (!mayRate && votes.length === 0) return null;

  return (
    <>
      <button type="button" className={`button ${blocked && votes.length === 0 ? "button--blocked" : ""}`} aria-disabled={(blocked && votes.length === 0) || undefined}
        onClick={() => (blocked && votes.length === 0 ? showToast({ type: "error", ...BLOCKED_NOTICE }) : setOpen(true))}>
        <ThumbsUp size={16} aria-hidden="true" />
        <Bi label={{ py: "Yǔyīn fǎnkuì", en: "Voice feedback" }} reportable={false} />
        {votes.length > 0 && <strong>{votes.length}</strong>}
      </button>
      {open && (
        <Dialog title={{ py: "Yǔyīn fǎnkuì", en: "Voice feedback" }} onClose={() => setOpen(false)} busy={pending}>
          {blocked && mayRate && <Bi label={BLOCKED_NOTICE} reportable={false} />}
          {canRate && (
            <form onSubmit={submit}>
              <div className="app-dialog-stack" role="radiogroup" aria-label="Rating">
                {RATINGS.map((option) => (
                  <button key={option.value} type="button" role="radio" aria-checked={rating === option.value}
                    className={`button ${rating === option.value ? "primary" : ""}`} onClick={() => { setRating(option.value); setError(""); }}>
                    <Bi label={option} reportable={false} />
                  </button>
                ))}
              </div>
              <div className="app-dialog-field">
                <label htmlFor={commentId}><Bi label={{ py: "Jiǎnduǎn shuōmíng (kě xuǎn)", en: "Short note (optional)" }} reportable={false} /></label>
                <ToneTextInput as="textarea" value={comment} onChange={setComment} inputProps={{ id: commentId, maxLength: 300, rows: 2 }} />
              </div>
              <ErrorBox message={error} />
              <DialogButtons pending={pending} disabled={!rating} label={{ py: "Fāsòng fǎnkuì", en: "Send feedback" }} onCancel={() => setOpen(false)} />
            </form>
          )}
          {votes.length > 0 && (
            <ul className="post-votes">
              {votes.map((vote) => {
                const given = RATINGS.find((option) => option.value === vote.rating);
                return (
                  <li key={vote.id} className="app-quote">
                    <div className="post-card-author">
                      <UserProfileLink userId={vote.user.id} name={vote.user.name} imageUrl={vote.user.profileImageUrl} size={28} />
                      <CommunityRoleBadge role={vote.user.role} nativeSpeaker={vote.user.nativeSpeaker} single reportable={false} />
                    </div>
                    {given && <Bi label={given} reportable={false} className="mt-1" />}
                    {vote.comment && <p className="mt-1"><PinyinText text={vote.comment} /></p>}
                  </li>
                );
              })}
            </ul>
          )}
        </Dialog>
      )}
    </>
  );
}
