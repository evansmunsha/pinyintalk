import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { PrivacySwitches } from "@/components/PrivacySwitches";
import { ProfileDetailsForm } from "@/components/ProfileDetailsForm";
import { isMistakeReportAdmin } from "@/lib/admin";
import { ownPrivacy } from "@/lib/privacy";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

// "Edit profile": what other learners see about you, and who may see it.
export default async function EditProfilePage() {
  const userId = await requireUserId();
  const [user, privacy, isAdmin] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { role: true, name: true, pinyinName: true, bio: true, spokenLanguages: true, profileImageUrl: true } }),
    ownPrivacy(userId),
    isMistakeReportAdmin(userId),
  ]);
  return (
    <section className="stack-page">
      <BackLink href="/me" />
      <h1><Bi label={{ py: "Biānjí zīliào", en: "Edit profile" }} /></h1>
      <ProfileDetailsForm userId={userId} imageUrl={user.profileImageUrl} initial={{ name: user.name, pinyinName: user.pinyinName ?? "", bio: user.bio ?? "", languages: user.spokenLanguages.join(", ") }} />
      {/* Teachers and the admin always have a public profile. */}
      {user.role !== "teacher" && !isAdmin && <PrivacySwitches initial={privacy} />}
    </section>
  );
}
