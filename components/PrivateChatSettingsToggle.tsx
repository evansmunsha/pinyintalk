"use client";

import { useState, useTransition } from "react";
import { togglePrivateChatSettingsAction } from "@/app/actions/social";
import { ErrorBox } from "@/components/Bi";
import { Help } from "@/components/Help";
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
      <Help label={on ? { py: "Guānzhù nǐ de rén kěyǐ yāoqǐng nǐ", en: "People who follow you can invite you." } : { py: "Méiyǒu rén kěyǐ yāoqǐng nǐ. Jiù de liáotiān hái zài", en: "Nobody can invite you. Your open chats stay." }} />
      <ErrorBox message={error} />
    </section>
  );
}
