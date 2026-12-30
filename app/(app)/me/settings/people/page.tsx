import { UserPlus } from "lucide-react";
import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import { SettingsHeader } from "@/components/PageHeader";
import { PrivacySwitches } from "@/components/PrivacySwitches";
import { PrivateChatSettingsToggle } from "@/components/PrivateChatSettingsToggle";
import { ProfileBlockButton } from "@/components/ProfileBlockButton";
import { RowCard } from "@/components/RowCard";
import { UserProfileLink } from "@/components/UserProfileLink";
import { isMistakeReportAdmin } from "@/lib/admin";
import { waitingRequestCount } from "@/lib/follow";
import { hidePicture, privacyFor } from "@/lib/privacy";
import prisma from "@/lib/prisma";
import { ownVisibility } from "@/lib/profile-visibility";
import { requireUserId } from "@/lib/session";
import { HELP } from "@/lib/ui-text";

// Settings, People and privacy: who sees your profile, who may invite you to a chat, and blocked people.
export default async function PeoplePrivacyPage() {
  const userId = await requireUserId();
  const [user, own, isAdmin, waiting, blocks] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { role: true, chatInvitesEnabled: true } }),
    ownVisibility(userId),
    isMistakeReportAdmin(userId),
    waitingRequestCount(userId),
    prisma.userBlock.findMany({ where: { blockerId: userId }, orderBy: { createdAt: "desc" }, select: { blockedUser: { select: { id: true, name: true, profileImageUrl: true } } } }),
  ]);
  const privacy = await privacyFor(userId, blocks.map((block) => block.blockedUser.id));

  return (
    <section className="stack-page">
      <SettingsHeader title={{ py: "Rén hé yǐnsī", en: "People and privacy" }} help={HELP.settingsPeople} />

      {/* Teachers and the admin always have a public profile. */}
      {user.role === "teacher" || isAdmin
        ? (
          <section className="card form-stack">
            <h2><Bi label={{ py: "Shéi kěyǐ kàn hé guānzhù wǒ", en: "Who can see and follow me" }} reportable={false} /></h2>
            <Bi label={{ py: "Suǒyǒu rén", en: "Everyone" }} reportable={false} />
            <Help label={{ py: "Jiāoxué zīliào yízhí shì gōngkāi de, shéi dōu kěyǐ guānzhù nǐ", en: "A Teaching profile is always public, and everyone can follow you." }} />
          </section>
        )
        : <PrivacySwitches initial={{ visibility: own.visibility, hidePicture: own.hidePicture }} ready={own.ready} />}

      {/* A public profile has no requests, so teachers see this only when somebody still waits. */}
      {(waiting > 0 || !(user.role === "teacher" || isAdmin)) && <RowCard href="/me/settings/people/requests" icon={UserPlus} title={{ py: "Guānzhù qǐngqiú", en: "Follow requests" }} help={HELP.shortcutRequests} count={waiting} />}

      <PrivateChatSettingsToggle initial={user.chatInvitesEnabled} />

      <section className="card form-stack" id="blocked">
        <h2><Bi label={{ py: "Lāhēi de rén", en: "Blocked people" }} /></h2>
        <Help label={{ py: "Lāhēi yǐhòu, nǐmen bù néng xiě xiāoxi, guānzhù huò huífù. Tiězi hái kàndào", en: "A block stops messages, invitations, follows, likes and replies between you two. It does not hide posts. You can undo it here." }} />
        {blocks.length === 0 && <Help label={{ py: "Nǐ méiyǒu lāhēi rènhé rén", en: "You have not blocked anybody." }} />}
        <ul className="form-stack">
          {blocks.map(({ blockedUser }) => (
            <li key={blockedUser.id} className="flex flex-wrap items-center justify-between gap-2">
              <UserProfileLink userId={blockedUser.id} name={blockedUser.name} imageUrl={hidePicture(privacy, blockedUser).profileImageUrl} />
              <ProfileBlockButton userId={blockedUser.id} initialBlocked showReport={false} />
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}
