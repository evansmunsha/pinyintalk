"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban } from "lucide-react";
import { blockUserAction } from "@/app/actions/social";
import { Pair } from "@/components/pair";

export function ProfileBlockButton({
  userId,
  initialBlocked,
}: {
  userId: string;
  initialBlocked: boolean;
}) {
  const router = useRouter();
  const [blocked, setBlocked] = useState(initialBlocked);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();

  function block() {
    setMessage("");
    start(async () => {
      const result = await blockUserAction(userId);
      if (result.ok) {
        setBlocked(true);
        setConfirming(false);
        setMessage("This learner is blocked.");
        router.refresh();
      } else {
        setMessage(result.error);
      }
    });
  }

  return (
    <div className="profile-rebuild__block">
      <button
        type="button"
        className="profile-rebuild__manage"
        disabled={blocked || pending}
        onClick={() => {
          setMessage("");
          setConfirming((current) => !current);
        }}
      >
        <Ban size={16} aria-hidden="true" />
        <Pair
          py={blocked ? "Yǐ lāhēi" : "Lāhēi"}
          en={blocked ? "Blocked" : "Block learner"}
          reportable={false}
        />
      </button>
      {confirming && !blocked && (
        <div className="profile-rebuild__block-confirm" role="group" aria-label="Confirm blocking learner">
          <Pair
            py="Lāhēi zhège xuéxí zhě?"
            en="Block this learner? They will not be able to contact you."
            reportable={false}
          />
          <div className="profile-rebuild__menu-row">
            <button
              type="button"
              className="profile-rebuild__menu-action"
              disabled={pending}
              onClick={() => setConfirming(false)}
            >
              <Pair py="Qǔxiāo" en="Cancel" reportable={false} />
            </button>
            <button
              type="button"
              className="profile-rebuild__menu-action"
              disabled={pending}
              onClick={block}
            >
              <Pair py={pending ? "Zhèngzài lāhēi" : "Lāhēi"} en={pending ? "Blocking…" : "Block"} reportable={false} />
            </button>
          </div>
        </div>
      )}
      {message && (
        <p className="profile-rebuild__block-message" role="status">
          <Pair py={blocked ? "Yǐ lāhēi" : "Wèi néng wánchéng"} en={message} reportable={false} />
        </p>
      )}
    </div>
  );
}
