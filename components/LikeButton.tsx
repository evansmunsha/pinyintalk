"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { setLikeAction } from "@/app/actions/likes";
import { setVideoLikeAction } from "@/app/actions/teaching-videos";
import { Bi } from "@/components/Bi";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { errorLabel } from "@/lib/ui-text";

// Like a post or a teaching video, or take the like away with a second tap. The heart changes at once.
// If saving fails, it goes back and a message says why.
export function LikeButton({ questionId, video = false, likes }: { /** The id of the post or the video. */ questionId: string; /** True for a teaching video. */ video?: boolean; likes: { count: number; mine: boolean } }) {
  const router = useRouter();
  const [shown, setShown] = useOptimistic(likes);
  const [pending, start] = useTransition();

  function toggle() {
    const like = !shown.mine;
    start(async () => {
      setShown({ mine: like, count: Math.max(0, shown.count + (like ? 1 : -1)) });
      const result = await orNetworkError((video ? setVideoLikeAction : setLikeAction)(questionId, like));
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
