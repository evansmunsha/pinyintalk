import Link from "next/link";
import { UserPlus } from "lucide-react";
import { BackToSettings } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { PrivacySwitches } from "@/components/PrivacySwitches";
import { PrivateChatSettingsToggle } from "@/components/PrivateChatSettingsToggle";
import { ProfileBlockButton } from "@/components/ProfileBlockButton";
import { UserProfileLink } from "@/components/UserProfileLink";
import { isMistakeReportAdmin } from "@/lib/admin";
import { waitingRequestCount } from "@/lib/follow";
import { hidePicture, ownPrivacy, privacyFor } from "@/lib/privacy";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

// Settings, People and privacy: who sees your profile, who may invite you to a chat, and blocked people.
export default async function PeoplePrivacyPage() {
  const userId = await requireUserId();
  const [user, own, isAdmin, waiting, blocks] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { role: true, chatInvitesEnabled: true } }),
    ownPrivacy(userId),
    isMistakeReportAdmin(userId),
    waitingRequestCount(userId),
    prisma.userBlock.findMany({ where: { blockerId: userId }, orderBy: { createdAt: "desc" }, select: { blockedUser: { select: { id: true, name: true, profileImageUrl: true } } } }),
  ]);
  const privacy = await privacyFor(userId, blocks.map((block) => block.blockedUser.id));

  return (
    <section className="stack-page">
      <BackToSettings />
      <h1><Bi label={{ py: "Rén hé yǐnsī", en: "People and privacy" }} /></h1>

      {/* Teachers and the admin always have a public profile. */}
      {user.role === "teacher" || isAdmin
        ? <p className="card">The profile of a teacher and of the admin is always public, so everybody can follow you at once.</p>
        : <PrivacySwitches initial={own} />}

      <Link href="/me/settings/people/requests" className="button">
        <UserPlus size={16} aria-hidden="true" />
        <Bi label={{ py: "Guānzhù qǐngqiú", en: "Follow requests" }} reportable={false} />
        {waiting > 0 && <strong>{waiting}</strong>}
      </Link>

      <PrivateChatSettingsToggle initial={user.chatInvitesEnabled} />

      <section className="card form-stack" id="blocked">
        <h2><Bi label={{ py: "Lāhēi de rén", en: "Blocked people" }} /></h2>
        {blocks.length === 0 && <Bi label={{ py: "Nǐ méiyǒu lāhēi rènhé rén", en: "You have not blocked anybody" }} reportable={false} />}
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
