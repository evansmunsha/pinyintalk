"use client";

import { togglePrivateChatSettingsAction } from "@/app/actions/social";
import { ChoiceCard } from "@/components/ChoiceCard";

// Settings, People and privacy: who can invite me to a private chat. The server checks it before every invitation.
export function PrivateChatSettingsToggle({ initial }: { initial: boolean }) {
  return (
    <ChoiceCard
      id="invite"
      title={{ py: "Shéi kěyǐ yāoqǐng wǒ liáotiān", en: "Who can invite me to chat" }}
      help={{ py: "Nǐ kěyǐ jiēshòu huò jùjué měi gè yāoqǐng", en: "You can accept or decline every invitation." }}
      choices={[
        { key: "followers", label: { py: "Guānzhù wǒ de rén", en: "People who follow me" }, help: { py: "Tāmen kěyǐ gěi nǐ fā yí gè yāoqǐng", en: "They can send you an invitation." } },
        { key: "nobody", label: { py: "Méiyǒu rén", en: "Nobody" }, help: { py: "Jiù de liáotiān hái zài", en: "No new invitations. Your open chats stay." } },
      ]}
      initial={initial ? "followers" : "nobody"}
      onSave={(key) => togglePrivateChatSettingsAction(key === "followers")}
    />
  );
}
