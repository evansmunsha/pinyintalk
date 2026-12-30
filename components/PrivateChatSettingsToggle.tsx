"use client";

import { togglePrivateChatSettingsAction } from "@/app/actions/social";
import { ChoiceCard } from "@/components/ChoiceCard";

// Settings, People and privacy: who can invite me to a private chat. The server checks it before every invitation.
export function PrivateChatSettingsToggle({ initial }: { initial: boolean }) {
  return (
    <ChoiceCard
      id="invite"
      title={{ py: "Shéi kěyǐ yāoqǐng wǒ liáotiān", en: "Who can invite me to chat" }}
      help={{ py: "Nǐ jiēshòu yǐhòu, tāmen cái néng gěi nǐ xiě. Zhè bú huì guānbì jiù de liáotiān", en: "Nobody can write to you before you accept. This does not close chats you already have." }}
      choices={[
        { key: "followers", label: { py: "Guānzhù wǒ de rén", en: "People who follow me" }, help: { py: "Tāmen kěyǐ gěi nǐ fā yí gè yāoqǐng", en: "They can send you an invitation." } },
        { key: "nobody", label: { py: "Méiyǒu rén", en: "Nobody" }, help: { py: "Méiyǒu xīn de yāoqǐng. Xiǎng tíngzhǐ jiù de liáotiān, kěyǐ lāhēi", en: "No new invitations. To stop an open chat, block the person." } },
      ]}
      initial={initial ? "followers" : "nobody"}
      onSave={(key) => togglePrivateChatSettingsAction(key === "followers")}
    />
  );
}
