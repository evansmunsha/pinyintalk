"use client";

import { useState, useTransition } from "react";
import { savePrivacyAction } from "@/app/actions/settings";
import { Bi, ErrorBox } from "@/components/Bi";
import { ChoiceCard, type Choice } from "@/components/ChoiceCard";
import { Help } from "@/components/Help";
import { SwitchRow } from "@/components/SwitchRow";
import { orNetworkError } from "@/lib/safe-action";
import type { Visibility } from "@/lib/profile-visibility";
import { showToast } from "@/lib/toast";
import type { Label } from "@/lib/ui-text";

type Privacy = { visibility: Visibility; hidePicture: boolean };

const CHOICES: (Choice & { key: Visibility })[] = [
  { key: "everyone", label: { py: "Suǒyǒu rén", en: "Everyone" }, help: { py: "Dàjiā dōu kěyǐ kàn, yě kěyǐ guānzhù nǐ", en: "Any signed in person sees it. Follow works at once." } },
  { key: "followers", label: { py: "Wǒ jiēshòu de guānzhùzhě", en: "Followers I accept" }, help: { py: "Bié rén xiān wèn, nǐ shuō kěyǐ, tāmen cái kàndào", en: "People ask to follow. After your yes, they see it." } },
  { key: "following", label: { py: "Wǒ guānzhù de rén", en: "People I follow" }, help: { py: "Zhǐyǒu nǐ guānzhù de rén cái kàndào", en: "Only people you follow see it." } },
  { key: "nobody", label: { py: "Zhǐyǒu wǒ", en: "Only me" }, help: { py: "Méiyǒu rén kàndào, guānzhù nǐ de rén yě bù xíng", en: "Nobody else sees it, not even followers." } },
];

// What each choice means for the Follow button.
const FOLLOW: Record<Visibility, { now: Label; help: Label }> = {
  everyone: { now: { py: "Suǒyǒu rén, bú yòng wèn nǐ", en: "Everyone, without asking" }, help: { py: "Yào xiān wèn nǐ? Zài shàngmiàn xuǎn bié de", en: "Want people to ask first? Choose another answer above." } },
  followers: { now: { py: "Suǒyǒu rén, dànshì yào xiān wèn nǐ", en: "Everyone, but they must ask you first" }, help: { py: "Zài “Guānzhù qǐngqiú” lǐ jiēshòu huò jùjué", en: "You accept or decline them under Follow requests." } },
  following: { now: { py: "Suǒyǒu rén, dànshì yào xiān wèn nǐ", en: "Everyone, but they must ask you first" }, help: { py: "Guānzhù nǐ de rén, yě yào nǐ guānzhù tā, cái kàndào zīliào", en: "A follower sees your profile only when you follow them too." } },
  nobody: { now: { py: "Xiànzài méiyǒu xīn de rén", en: "No new people now" }, help: { py: "Yǐjīng guānzhù nǐ de rén hái zài", en: "People who follow you already stay." } },
};

// Settings, People and privacy: who can see my profile, and who can follow me. Teachers and the admin do not see these cards.
// Both come from one saved choice, so the second card only explains what happens. Posts in Community stay public.
export function PrivacySwitches({ initial, ready }: { initial: Privacy; /** False before the database push: the last two choices cannot be saved yet. */ ready: boolean }) {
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
        help={{ py: "Zhè shì nǐ de zīliào hé jièshào. Nǐ de míngzi hé shèqū de tiězi, dàjiā hái kàndào", en: "This is about your profile page and your About text. It does not hide your name, or your posts in Community." }}
        choices={ready ? CHOICES : CHOICES.slice(0, 2)}
        initial={initial.visibility}
        onSave={(key) => save({ ...now, visibility: key as Visibility })}
      >
        {(chosen) => chosen !== "everyone" && (
          <>
            <Help label={{ py: "Xuǎn “Suǒyǒu rén” yǐhòu, suǒyǒu qǐngqiú dōu huì tōngguò", en: "If you choose Everyone again, all waiting requests are accepted." }} />
            <SwitchRow label={{ py: "Duì méi guānzhù wǒ de rén yǐncáng zhàopiàn", en: "Hide my picture from people who do not follow me" }} on={now.hidePicture} disabled={pending} onChange={changePicture} />
            <Help label={{ py: "Tāmen kàndào yí gè zìmǔ, bú shì zhàopiàn. Nǐ de míngzi hái kàndào", en: "People who do not follow you see a letter instead of your picture. They still see your name and your badge." }} />
            <ErrorBox message={error} />
          </>
        )}
      </ChoiceCard>

      <section className="card form-stack">
        <h2><Bi label={{ py: "Shéi kěyǐ guānzhù wǒ", en: "Who can follow me" }} reportable={false} /></h2>
        <Bi label={FOLLOW[now.visibility].now} reportable={false} />
        <Help label={FOLLOW[now.visibility].help} />
      </section>
    </>
  );
}
