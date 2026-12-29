"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { setLikeAction, setReplyLikeAction } from "@/app/actions/likes";
import { setCommentLikeAction, setVideoLikeAction } from "@/app/actions/teaching-videos";
import { Bi } from "@/components/Bi";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { errorLabel } from "@/lib/ui-text";

const SAVE = { post: setLikeAction, reply: setReplyLikeAction, video: setVideoLikeAction, comment: setCommentLikeAction };

// Like a post, a reply, a teaching video or a comment, or take the like away with a second tap. The heart changes at once.
// If saving fails, it goes back and a message says why. Only the number is shown. Nobody can see who likes something.
export function LikeButton({ kind = "post", id, likes }: { kind?: keyof typeof SAVE; id: string; likes: { count: number; mine: boolean } }) {
  const router = useRouter();
  const [shown, setShown] = useOptimistic(likes);
  const [pending, start] = useTransition();

  function toggle() {
    const like = !shown.mine;
    start(async () => {
      setShown({ mine: like, count: Math.max(0, shown.count + (like ? 1 : -1)) });
      const result = await orNetworkError(SAVE[kind](id, like));
      if (!result.ok) showToast({ type: "error", ...errorLabel(result.error) });
      else router.refresh();
    });
  }

  return (
    <button type="button" className="button" aria-pressed={shown.mine} disabled={pending} onClick={toggle}>
      <Heart size={16} aria-hidden="true" fill={shown.mine ? "currentColor" : "none"} />
      <Bi label={shown.mine ? { py: "Yǐ xǐhuan", en: "Liked" } : { py: "Xǐhuan", en: "Like" }} reportable={false} />
      {shown.count > 0 && <strong>{shown.count}</strong>}
    </button>
  );
}

// The number of likes for the owner, who cannot like their own words.
export function LikeCount({ count }: { count: number }) {
  if (count === 0) return null;
  return <span className="like-count"><Heart size={16} aria-label={count === 1 ? "Like" : "Likes"} /><strong>{count}</strong></span>;
}
