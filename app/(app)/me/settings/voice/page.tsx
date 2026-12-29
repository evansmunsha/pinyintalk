import { EnglishAfterToggle } from "@/components/EnglishAfterToggle";
import { SettingsHeader } from "@/components/PageHeader";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { HELP } from "@/lib/ui-text";

// Settings, Voice: what you hear.
export default async function VoiceSettingsPage() {
  const userId = await requireUserId();
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { englishAfterChinese: true } });
  return (
    <section className="stack-page">
      <SettingsHeader title={{ py: "Yǔyīn", en: "Voice" }} help={HELP.settingsVoice} />
      <EnglishAfterToggle initial={user.englishAfterChinese} />
    </section>
  );
}
