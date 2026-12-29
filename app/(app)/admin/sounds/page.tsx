import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
import { SoundList } from "@/components/SoundList";
import { requireAdmin } from "@/lib/admin-log";
import { readSounds } from "@/lib/sound-check";
import "../admin.css";

// Making one sound can take up to half a minute.
export const maxDuration = 60;

// Check the sounds: the admin hears every phrase of the app, marks it as good or wrong, and makes a wrong one again.
export default async function SoundsPage() {
  // Permission check: other people see the normal "not found" page.
  await requireAdmin();
  const { rows, ready, onlyLetters } = await readSounds();
  return (
    <section className="stack-page">
      <PageHeader back="/admin" title={{ py: "Jiǎnchá shēngyīn", en: "Check the sounds" }} help={{ py: "Tīng měi gè duǎnyǔ. Bú duì de, chóng zuò", en: "Listen to each phrase. Learners do not hear a sound you mark as wrong, until you make it again." }} />
      {!ready && <p className="app-quote"><Bi label={{ py: "Zhèlǐ hái bù néng bǎocún", en: "You can listen, but nothing can be saved yet. Run the database push first." }} reportable={false} /></p>}
      {onlyLetters > 0 && <Help label={{ py: "Yǒuxiē rén zìjǐ xiě de duǎnyǔ bú zài zhèlǐ", en: `${onlyLetters} more sounds are for words people typed themselves. The app does not know these words, so their sound may be less good. They are not in this list.` }} />}
      <SoundList rows={rows} ready={ready} />
    </section>
  );
}
