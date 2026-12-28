"use client";

import { useState, useTransition } from "react";
import { Bi } from "@/components/Bi";
import { togglePrivateChatSettingsAction } from "@/app/actions/social";
import { orNetworkError } from "@/lib/safe-action";

export function PrivateChatSettingsToggle({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();

  function toggle() {
    const next = !on;
    setOn(next);
    start(async () => {
      const res = await orNetworkError(togglePrivateChatSettingsAction(next));
      if (!res.ok) setOn(!next);
    });
  }

  return (
    <button role="switch" aria-checked={on} onClick={toggle} disabled={pending}
      className="flex min-h-14 w-full items-center justify-between gap-3 rounded-lg bg-white p-4 text-left shadow-sm">
      <Bi label={{ py: "Sīxiàng yāoqǐng", en: "Private-chat invitations" }} align="start" />
      <span className="flex shrink-0 items-center gap-2" aria-hidden="true">
        <span className="min-w-8 text-right text-xs font-bold">{on ? "ON" : "OFF"}</span>
        <span className="pt-switch-track" data-state={on ? "on" : "off"}>
          <span className="pt-switch-thumb" />
        </span>
      </span>
    </button>
  );
}
