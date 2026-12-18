"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { submitCommunityVoiceFeedbackAction } from "@/app/actions/community-feedback";
import { Bi, ErrorBox } from "@/components/Bi";
import { PinyinText } from "@/components/PinyinText";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { UserProfileLink } from "@/components/UserProfileLink";
import { ToneTextInput } from "@/components/ToneTextInput";

type Vote = {
  id: string;
  rating: string;
  comment: string | null;
  user: { id: string; name: string; profileImageUrl: string | null; role: string; nativeSpeaker: boolean };
};

const RATINGS = [
  { value: "sounds_native", py: "tīng qǐlái hěn dìdao", en: "Sounds native" },
  { value: "almost_there", py: "kuài yào shuō hǎo le", en: "Almost there" },
  { value: "needs_practice", py: "xūyào zài liànxí", en: "Needs practice" },
] as const;

export function CommunityVoiceFeedback({
  questionId,
  votes,
  currentUserId,
  isOwner,
}: {
  questionId: string;
  votes: Vote[];
  currentUserId: string;
  isOwner: boolean;
}) {
  const router = useRouter();
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  const [rating, setRating] = useState<(typeof RATINGS)[number]["value"] | null>(null);
  const commentInputId = useId();
  const alreadyVoted = votes.some((vote) => vote.user.id === currentUserId);

  function submitFeedback() {
    if (!rating) {
      setError("Choose a rating before sending feedback.");
      return;
    }
    setError("");
    start(async () => {
      const result = await submitCommunityVoiceFeedbackAction({ questionId, rating, comment });
      if (result.ok) {
        setSent(true);
        router.refresh();
      }
      else setError(result.error);
    });
  }

  return (
    <section className="space-y-2 bg-indigo-50 p-3" style={{ borderRadius: "8px" }}>
      <h3 className="font-semibold"><Bi label={{ py: "tīng yīnyǔ yǐhòu de fǎnkuì", en: "Voice feedback" }} align="start" /></h3>
      {isOwner ? (
        <p className="text-sm text-stone-600">You can listen to your recording, but you can’t rate your own voice.</p>
      ) : alreadyVoted ? (
        <p className="text-sm text-stone-600">Thank you. You’ve already sent feedback on this recording.</p>
      ) : sent ? (
        <p role="status" className="text-sm text-emerald-800"><Bi label={{ py: "xièxie nǐ de fǎnkuì.", en: "Thank you for your feedback." }} align="start" /></p>
      ) : (
        <div className="space-y-3">
          <fieldset disabled={pending} className="space-y-2">
            <legend className="text-sm text-stone-600">Choose one rating. You can add an optional note below.</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {RATINGS.map((option) => {
                const points = votes.filter((vote) => vote.rating === option.value)
                  .reduce((sum, vote) => sum + (vote.user.role === "teacher" ? 2 : 1), 0);
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={rating === option.value}
                    onClick={() => { setRating(option.value); setError(""); }}
                    className={`min-h-12 rounded-lg border bg-white px-2 py-1 text-sm ${rating === option.value ? "border-indigo-700 ring-2 ring-indigo-300" : "border-indigo-200"}`}
                  >
                    <Bi label={{ py: option.py, en: option.en }} />
                    <span className="text-xs text-stone-500">{points} {points === 1 ? "vote" : "votes"}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
          <div className="block">
            <label htmlFor={commentInputId}>
              <Bi label={{ py: "kě xuǎn: nǎ yí gè cí huò shēngdiào xūyào xiūzhèng?", en: "Optional note to include with your rating" }} align="start" className="mb-1 text-sm" />
            </label>
            <ToneTextInput
              as="textarea"
              value={comment}
              onChange={setComment}
              defaultOpen={false}
              inputProps={{ id: commentInputId, maxLength: 300, rows: 2, placeholder: "Add a short note…", className: "w-full rounded-lg border border-stone-300 bg-white px-3 py-2" }}
            />
          </div>
          <button type="button" disabled={pending || !rating} onClick={submitFeedback}
            className="min-h-11 w-full rounded-lg bg-teal-700 px-4 text-white disabled:cursor-not-allowed disabled:opacity-60">
            <Bi label={{ py: pending ? "zhèngzài fāsòng" : "fāsòng fǎnkuì", en: pending ? "Sending…" : "Send feedback" }} />
          </button>
        </div>
      )}
      {votes.length > 0 && (
        <ul className="space-y-2">
          {votes.map((vote) => (
            <li key={vote.id} className="rounded-lg bg-white p-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <UserProfileLink userId={vote.user.id} name={vote.user.name} imageUrl={vote.user.profileImageUrl} size={32} />
                <CommunityRoleBadge role={vote.user.role} nativeSpeaker={vote.user.nativeSpeaker} />
                <Bi label={{ py: RATINGS.find((ratingOption) => ratingOption.value === vote.rating)?.py ?? "fǎnkuì", en: RATINGS.find((ratingOption) => ratingOption.value === vote.rating)?.en ?? "Feedback" }} />
              </div>
              {vote.comment && <p className="mt-1"><PinyinText text={vote.comment} /></p>}
            </li>
          ))}
        </ul>
      )}
      {error && <ErrorBox message={error} />}
    </section>
  );
}
