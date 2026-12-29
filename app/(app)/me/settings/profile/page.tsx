import Link from "next/link";
import { Bi } from "@/components/Bi";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { Help } from "@/components/Help";
import { LevelForm } from "@/components/LevelForm";
import { NativeSpeakerRequest } from "@/components/NativeSpeakerRequest";
import { SettingsHeader } from "@/components/PageHeader";
import { ProfileDetailsForm } from "@/components/ProfileDetailsForm";
import { isMistakeReportAdmin } from "@/lib/admin";
import { levelLockedUntil } from "@/lib/level-lock";
import { nativeState } from "@/lib/native-speaker";
import { ownPrivacy } from "@/lib/privacy";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { HELP } from "@/lib/ui-text";

// Settings, Profile: what other people see about you.
export default async function ProfileSettingsPage() {
  const userId = await requireUserId();
  const [user, privacy, isAdmin] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { role: true, nativeSpeaker: true, proficiencyLevelSetAt: true, name: true, pinyinName: true, bio: true, spokenLanguages: true, profileImageUrl: true } }),
    ownPrivacy(userId),
    isMistakeReportAdmin(userId),
  ]);
  const native = await nativeState(userId, user.nativeSpeaker);
  const alwaysPublic = user.role === "teacher" || isAdmin;
  const locked = levelLockedUntil(user.proficiencyLevelSetAt)?.toLocaleDateString("en", { day: "numeric", month: "long" }) ?? null;

  return (
    <section className="stack-page">
      <SettingsHeader title={{ py: "Gèrén zīliào", en: "Profile" }} help={HELP.settingsProfile} />
      <Link href={`/people/${encodeURIComponent(userId)}`} className="button"><Bi label={{ py: "Kàn wǒ de zīliào", en: "View my profile" }} reportable={false} /></Link>
      <ProfileDetailsForm imageUrl={user.profileImageUrl} initial={{ name: user.name, pinyinName: user.pinyinName ?? "", bio: user.bio ?? "", languages: user.spokenLanguages.join(", ") }} />

      {/* Teachers and native speakers show their role, never a level. */}
      <section className="card form-stack" id="badge">
        <h2><Bi label={{ py: "Shuǐpíng hé biāozhì", en: "Level and badge" }} /></h2>
        <CommunityRoleBadge role={user.role} nativeSpeaker={user.nativeSpeaker} reportable={false} />
        {user.role !== "teacher" && !user.nativeSpeaker && <LevelForm key={user.role} role={user.role} lockedUntil={locked} />}
        <NativeSpeakerRequest key={native.step} {...native} />
      </section>

      {/* The switches are in one place only: People and privacy. */}
      <section className="card form-stack">
        <h2><Bi label={{ py: "Shéi kěyǐ kàn", en: "Who can see your profile" }} /></h2>
        <Help label={alwaysPublic ? { py: "Lǎoshī de zīliào shéi dōu kěyǐ kàn", en: "Everybody. A teacher's profile is always public." } : privacy.privateProfile ? { py: "Zhǐyǒu nǐ jiēshòu de rén kěyǐ kàn", en: "Only followers you accepted." } : { py: "Shéi dōu kěyǐ kàn", en: "Everybody in the app." }} />
        {!alwaysPublic && <Link href="/me/settings/people" className="button"><Bi label={{ py: "Rén hé yǐnsī", en: "Change it in People and privacy" }} reportable={false} /></Link>}
      </section>
    </section>
  );
}
