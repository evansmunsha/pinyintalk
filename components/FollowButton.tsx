"use client";

import { useState, useTransition } from "react";
import { unstable_rethrow, useRouter } from "next/navigation";
import { toggleFollowAction } from "@/app/actions/social";
import { Bi, ErrorBox } from "@/components/Bi";
import { T } from "@/lib/ui-text";

// Follow or stop following a person. The page refreshes so the chat button shows the next step.
export function FollowButton({ userId, initial }: { userId: string; initial: boolean }) {
  const router = useRouter();
  const [following, setFollowing] = useState(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function toggle() {
    setError("");
    start(async () => {
      try {
        const result = await toggleFollowAction(userId);
        if (!result.ok) return setError(result.error);
        setFollowing(Boolean(result.following));
        router.refresh();
      } catch (error) {
        // Moving to another page is not a network problem.
        unstable_rethrow(error);
        setError("Network problem. Please try again.");
      }
    });
  }

  return (
    <>
      <button type="button" onClick={toggle} disabled={pending} aria-pressed={following} className={`button ${following ? "" : "primary"}`}>
        <Bi label={following ? T.following : T.follow} reportable={false} />
      </button>
      <ErrorBox message={error} />
    </>
  );
}
