"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setFollowAction } from "@/app/actions/social";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { BlockedButton } from "@/components/BlockedButton";
import { Help } from "@/components/Help";
import type { FollowState } from "@/lib/follow";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { NO_FOLLOWERS, T } from "@/lib/ui-text";

const SENT = { py: "Yǐ fāsòng qǐngqiú", en: "Request sent" };
const CANCEL = { py: "Qǔxiāo qǐngqiú", en: "Cancel request" };

// Follow or stop following a person. With a private profile, Follow sends a request first.
// A tap on "Request sent" asks if the person wants to take the request back.
// The state always comes from the server. After a save the page brings the new state by itself.
export function FollowButton({ userId, initial: state }: { userId: string; initial: FollowState }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function save(follow: boolean) {
    setError("");
    setAsking(false);
    start(async () => {
      const result = await orNetworkError(setFollowAction(userId, follow));
      if (!result.ok) return setError(result.error);
      if (result.state === "waiting") showToast({ type: "success", py: SENT.py, en: "Request sent. This person must accept it first." });
      // The page refreshes, so the chat button shows the next step.
      router.refresh();
    });
  }

  // "Only me": the button is off and one line says why.
  if (state === "closed") return <><BlockedButton label={T.follow} notice={NO_FOLLOWERS} /><Help label={NO_FOLLOWERS} /></>;

  return (
    <>
      <button type="button" onClick={() => (state === "waiting" ? setAsking(true) : save(state === "none"))} disabled={pending} aria-pressed={state === "following"} className={`button ${state === "none" ? "primary" : ""}`}>
        <Bi label={state === "following" ? T.following : state === "waiting" ? SENT : T.follow} reportable={false} />
      </button>
      {asking && (
        <ConfirmDialog
          title={CANCEL}
          message={{ py: "Yào qǔxiāo guānzhù qǐngqiú ma?", en: "Take back your request to follow this person?" }}
          confirmLabel={CANCEL}
          danger
          onCancel={() => setAsking(false)}
          onConfirm={() => save(false)}
        />
      )}
      <ErrorBox message={error} />
    </>
  );
}
