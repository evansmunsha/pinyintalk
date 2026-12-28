import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { ProfileDetailsForm } from "@/components/ProfileDetailsForm";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

// "Edit profile": what other learners see about you.
export default async function EditProfilePage() {
  const userId = await requireUserId();
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true, pinyinName: true, bio: true, spokenLanguages: true, profileImageUrl: true } });
  return (
    <section className="stack-page">
      <BackLink href="/me" />
      <h1><Bi label={{ py: "Biānjí zīliào", en: "Edit profile" }} /></h1>
      <ProfileDetailsForm userId={userId} imageUrl={user.profileImageUrl} initial={{ name: user.name, pinyinName: user.pinyinName ?? "", bio: user.bio ?? "", languages: user.spokenLanguages.join(", ") }} />
    </section>
  );
}
