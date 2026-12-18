"use client";

import { useState, useTransition } from "react";
import { toggleFollowAction } from "@/app/actions/social";
import { Bi, ErrorBox } from "@/components/Bi";
import { T } from "@/lib/ui-text";

export function FollowButton({ userId, initial }: { userId: string; initial: boolean }) {
  const [following, setFollowing] = useState(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function toggle() {
    setError("");
    start(async () => {
      const res = await toggleFollowAction(userId);
      if (res.ok && typeof res.following === "boolean") setFollowing(res.following);
      else if (!res.ok) setError(res.error);
    });
  }

  return (
    <div className="space-y-1">
      <button onClick={toggle} disabled={pending} aria-pressed={following}
        className={`min-h-11 border px-4 ${following ? "border-teal-600 bg-teal-50 text-teal-800" : "border-stone-300 bg-white"}`}
        style={{ borderRadius: "8px" }}>
        <Bi label={following ? T.following : T.follow} />
      </button>
      <ErrorBox message={error} />
    </div>
  );
}
