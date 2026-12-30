"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { setLikeAction, setReplyLikeAction } from "@/app/actions/likes";
import { setCommentLikeAction, setVideoLikeAction } from "@/app/actions/teaching-videos";
import { Bi } from "@/components/Bi";
import { LikersDialog } from "@/components/LikersDialog";
import type { LikeKind } from "@/lib/notification-kinds";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { errorLabel } from "@/lib/ui-text";

const SAVE = { post: setLikeAction, reply: setReplyLikeAction, video: setVideoLikeAction, comment: setCommentLikeAction };

// Like a post, a reply, a teaching video or a comment, or take the like away with a second tap. The heart changes at once.
// If saving fails, it goes back and a message says why. Only the number is shown. Only the owner can see who likes it.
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

// The number of likes for the owner, who cannot like their own words. A tap opens the list of people who liked it.
export function LikeCount({ kind, id, count }: { kind: LikeKind; id: string; count: number }) {
  const [open, setOpen] = useState(false);
  if (count === 0) return null;
  return (
    <>
      <button type="button" className="button" aria-haspopup="dialog" aria-label={`${count} ${count === 1 ? "like" : "likes"}. See who liked it`} onClick={() => setOpen(true)}><Heart size={16} aria-hidden="true" /><strong>{count}</strong></button>
      {open && <LikersDialog kind={kind} id={id} onClose={() => setOpen(false)} />}
    </>
  );
}
