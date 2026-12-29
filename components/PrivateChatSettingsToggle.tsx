"use client";

import { useState, useTransition } from "react";
import { togglePrivateChatSettingsAction } from "@/app/actions/social";
import { ErrorBox } from "@/components/Bi";
import { SwitchRow } from "@/components/SwitchRow";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";

// "Allow private chat invitations", under Settings, People and privacy. The server checks it before every invitation.
export function PrivateChatSettingsToggle({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function change(next: boolean) {
    setError("");
    setOn(next);
    start(async () => {
      const result = await orNetworkError(togglePrivateChatSettingsAction(next));
      if (result.ok) return showToast({ type: "success", py: "Bǎocún le", en: "Saved" });
      setOn(!next);
      setError(result.error);
    });
  }

  return (
    <section className="card form-stack" aria-label="Private chat invitations">
      <SwitchRow label={{ py: "Yǔnxǔ sīxiàng liáotiān yāoqǐng", en: "Allow private chat invitations" }} on={on} disabled={pending} onChange={change} />
      <p className="form-help">On: people who follow you can invite you to a private chat. Off: nobody can invite you, not even your followers. Chats you already have stay open.</p>
      <ErrorBox message={error} />
    </section>
  );
}
