"use client";

import { useState, useTransition } from "react";
import { savePrivacyAction } from "@/app/actions/settings";
import { Bi, ErrorBox } from "@/components/Bi";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import type { Label } from "@/lib/ui-text";

type Privacy = { privateProfile: boolean; hidePicture: boolean };

// The private profile switches on the Edit profile page. They are saved at once. Teachers and the admin do not see them.
export function PrivacySwitches({ initial }: { initial: Privacy }) {
  const [saved, setSaved] = useState(initial);
  const [wanted, setWanted] = useState(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  // While saving, the switch already shows the new side. After an error it shows the saved side again.
  const shown = pending ? wanted : saved;

  function change(next: Privacy) {
    setError("");
    setWanted(next);
    start(async () => {
      const result = await orNetworkError(savePrivacyAction(next));
      if (!result.ok) return setError(result.error);
      setSaved(next);
      showToast({ type: "success", py: "Bǎocún le", en: "Saved" });
    });
  }

  return (
    <section className="card form-stack" id="private" aria-label="Private profile">
      <Switch label={{ py: "Sīrén zīliào", en: "Private profile" }} on={shown.privateProfile} disabled={pending} onChange={(on) => change({ ...saved, privateProfile: on })} />
      <p className="form-help">Only people who follow you see your profile. Everybody else sees your name and your picture. Your posts in the Community stay visible.</p>
      {shown.privateProfile && (
        <>
          <Switch label={{ py: "Duì méi guānzhù wǒ de rén yǐncáng zhàopiàn", en: "Hide my picture from people who do not follow me" }} on={shown.hidePicture} disabled={pending} onChange={(on) => change({ ...saved, hidePicture: on })} />
          <p className="form-help">They see the first letter of your name instead.</p>
        </>
      )}
      <ErrorBox message={error} />
    </section>
  );
}

// One row with words on the left and an on/off switch on the right.
function Switch({ label, on, disabled, onChange }: { label: Label; on: boolean; disabled: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={() => onChange(!on)} className="flex min-h-11 w-full items-center justify-between gap-3 text-left">
      <Bi label={label} reportable={false} />
      <span className="flex shrink-0 items-center gap-2" aria-hidden="true">
        <span className="text-xs font-bold">{on ? "ON" : "OFF"}</span>
        <span className="pt-switch-track" data-state={on ? "on" : "off"}><span className="pt-switch-thumb" /></span>
      </span>
    </button>
  );
}
