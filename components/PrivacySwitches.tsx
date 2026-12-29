"use client";

import { useState, useTransition } from "react";
import { savePrivacyAction } from "@/app/actions/settings";
import { ErrorBox } from "@/components/Bi";
import { Help } from "@/components/Help";
import { SwitchRow } from "@/components/SwitchRow";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";

type Privacy = { privateProfile: boolean; hidePicture: boolean };

// The private profile switches under Settings, People and privacy. They are saved at once. Teachers and the admin do not see them.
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
      <SwitchRow label={{ py: "Sīrén zīliào", en: "Private profile" }} on={shown.privateProfile} disabled={pending} onChange={(on) => change({ ...saved, privateProfile: on })} />
      <Help label={{ py: "Zhǐyǒu nǐ jiēshòu de rén kàndào nǐ de zīliào. Nǐ de tiězi dàjiā dōu kàndào", en: "Only followers you accept see your profile. Your posts stay visible." }} />
      {shown.privateProfile && <Help label={{ py: "Guāndiào yǐhòu, suǒyǒu qǐngqiú dōu huì tōngguò", en: "Switching it off accepts all waiting requests." }} />}
      {shown.privateProfile && (
        <>
          <SwitchRow label={{ py: "Duì méi guānzhù wǒ de rén yǐncáng zhàopiàn", en: "Hide my picture from people who do not follow me" }} on={shown.hidePicture} disabled={pending} onChange={(on) => change({ ...saved, hidePicture: on })} />
          <Help label={{ py: "Tāmen zhǐ kàndào nǐ míngzi de dì yī gè zìmǔ", en: "They see the first letter of your name." }} />
        </>
      )}
      <ErrorBox message={error} />
    </section>
  );
}
