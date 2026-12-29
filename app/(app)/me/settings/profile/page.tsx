import Link from "next/link";
import { Bi } from "@/components/Bi";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { LevelForm } from "@/components/LevelForm";
import { NativeSpeakerRequest } from "@/components/NativeSpeakerRequest";
import { SettingsHeader } from "@/components/PageHeader";
import { ProfileDetailsForm } from "@/components/ProfileDetailsForm";
import { levelLockedUntil } from "@/lib/level-lock";
import { nativeState } from "@/lib/native-speaker";
import { ifReady } from "@/lib/new-tables";
import { fillEmptyName } from "@/lib/person-name";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { EDIT_PROFILE, HELP } from "@/lib/ui-text";

// Settings, Profile: what other people see about you.
export default async function ProfileSettingsPage() {
  const userId = await requireUserId();
  const [user, teaching] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { role: true, nativeSpeaker: true, proficiencyLevelSetAt: true, name: true, pinyinName: true, bio: true, spokenLanguages: true, profileImageUrl: true } }),
    ifReady(() => prisma.teacherProfile.findUnique({ where: { userId }, select: { displayName: true } }), null),
  ]);
  const native = await nativeState(userId, user.nativeSpeaker);
  const name = await fillEmptyName(userId, user.name, teaching?.displayName);
  const locked = levelLockedUntil(user.proficiencyLevelSetAt)?.toLocaleDateString("en", { day: "numeric", month: "long" }) ?? null;

  return (
    <section className="stack-page">
      <SettingsHeader title={EDIT_PROFILE} help={HELP.settingsProfile} />
      <Link href={`/people/${encodeURIComponent(userId)}`} className="button"><Bi label={{ py: "Kàn wǒ de zīliào", en: "View my profile" }} reportable={false} /></Link>
      <ProfileDetailsForm imageUrl={user.profileImageUrl} initial={{ name, pinyinName: user.pinyinName ?? "", bio: user.bio ?? "", languages: user.spokenLanguages.join(", ") }} />

      {/* Teachers and native speakers show their role, never a level. */}
      <section className="card form-stack" id="badge">
        <h2><Bi label={{ py: "Shuǐpíng hé biāozhì", en: "Level and badge" }} /></h2>
        <CommunityRoleBadge role={user.role} nativeSpeaker={user.nativeSpeaker} reportable={false} />
        {user.role !== "teacher" && !user.nativeSpeaker && <LevelForm key={user.role} role={user.role} lockedUntil={locked} />}
        <NativeSpeakerRequest key={native.step} {...native} />
      </section>
    </section>
  );
}
