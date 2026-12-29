"use client";

import { useState, useTransition } from "react";
import { savePrivacyAction } from "@/app/actions/settings";
import { Bi, ErrorBox } from "@/components/Bi";
import { ChoiceCard, type Choice } from "@/components/ChoiceCard";
import { Help } from "@/components/Help";
import { SwitchRow } from "@/components/SwitchRow";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";

type Privacy = { privateProfile: boolean; hidePicture: boolean };

const CHOICES: Choice[] = [
  { key: "everyone", label: { py: "Suǒyǒu rén", en: "Everyone" }, help: { py: "Měi gè rén dōu kěyǐ kàn nǐ de zīliào", en: "Everybody in the app can open your profile." } },
  { key: "followers", label: { py: "Zhǐyǒu wǒ jiēshòu de rén", en: "Only followers I accept" }, help: { py: "Nǐ de tiězi, dàjiā hái kàndào", en: "Other people cannot open it. Your posts stay visible." } },
];

// Settings, People and privacy: who can see my profile, and who can follow me. Teachers and the admin do not see these cards.
// Both come from one saved choice (a private profile or not), so the second card only explains what happens.
export function PrivacySwitches({ initial }: { initial: Privacy }) {
  const [now, setNow] = useState(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  async function save(next: Privacy) {
    const result = await savePrivacyAction(next);
    if (result.ok) setNow(next);
    return result;
  }

  function changePicture(on: boolean) {
    setError("");
    start(async () => {
      const result = await orNetworkError(save({ ...now, hidePicture: on }));
      if (!result.ok) return setError(result.error);
      showToast({ type: "success", py: "Bǎocún le", en: "Saved" });
    });
  }

  return (
    <>
      <ChoiceCard
        id="private"
        title={{ py: "Shéi kěyǐ kàn wǒ de zīliào", en: "Who can see my profile" }}
        help={{ py: "Xuǎn yí gè", en: "Choose one. It is saved at once." }}
        choices={CHOICES}
        initial={initial.privateProfile ? "followers" : "everyone"}
        onSave={(key) => save({ ...now, privateProfile: key === "followers" })}
      >
        {(chosen) => chosen === "followers" && (
          <>
            <Help label={{ py: "Xuǎn “Suǒyǒu rén” yǐhòu, suǒyǒu qǐngqiú dōu huì tōngguò", en: "If you choose Everyone again, all waiting requests are accepted." }} />
            <SwitchRow label={{ py: "Duì méi guānzhù wǒ de rén yǐncáng zhàopiàn", en: "Hide my picture from people who do not follow me" }} on={now.hidePicture} disabled={pending} onChange={changePicture} />
            <Help label={{ py: "Tāmen zhǐ kàndào nǐ míngzi de dì yī gè zìmǔ", en: "They see the first letter of your name." }} />
            <ErrorBox message={error} />
          </>
        )}
      </ChoiceCard>

      <section className="card form-stack">
        <h2><Bi label={{ py: "Shéi kěyǐ guānzhù wǒ", en: "Who can follow me" }} reportable={false} /></h2>
        <Bi
          label={now.privateProfile
            ? { py: "Suǒyǒu rén, dànshì yào xiān wèn nǐ", en: "Everyone, but they must ask you first" }
            : { py: "Suǒyǒu rén, bú yòng wèn nǐ", en: "Everyone, without asking" }}
          reportable={false}
        />
        <Help label={now.privateProfile
          ? { py: "Zài “Guānzhù qǐngqiú” lǐ jiēshòu huò jùjué", en: "You accept or decline them under Follow requests." }
          : { py: "Yào xiān wèn nǐ? Zài shàngmiàn xuǎn “Zhǐyǒu wǒ jiēshòu de rén”", en: "Want people to ask first? Choose Only followers I accept, above." }} />
      </section>
    </>
  );
}
