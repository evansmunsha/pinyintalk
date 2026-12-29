import { BackToSettings } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { EnglishAfterToggle } from "@/components/EnglishAfterToggle";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

// Settings, Voice: what you hear.
export default async function VoiceSettingsPage() {
  const userId = await requireUserId();
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { englishAfterChinese: true } });
  return (
    <section className="stack-page">
      <BackToSettings />
      <h1><Bi label={{ py: "Yǔyīn", en: "Voice" }} /></h1>
      <EnglishAfterToggle initial={user.englishAfterChinese} />
    </section>
  );
}
