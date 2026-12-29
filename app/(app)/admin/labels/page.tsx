import Link from "next/link";
import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
import { LabelForm, UndoLabelButton } from "@/components/AdminForms";
import { Bi } from "@/components/Bi";
import { Pinyin } from "@/components/Pinyin";
import { requireAdmin } from "@/lib/admin-log";
import labelList from "@/lib/data/label-list.json";
import { timeAgoLabel } from "@/lib/dates";
import { labelKey } from "@/lib/label-key";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import "../admin.css";

const MAX_RESULTS = 40;
// "Hànyǔ" is also found when the admin types "hanyu".
const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// The label manager: find a label, correct it, and undo a change.
export default async function LabelsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const chosenKey = typeof params.key === "string" ? params.key : "";
  const [overrides, changes] = await ifReady(() => Promise.all([
    prisma.labelOverride.findMany(),
    prisma.labelChange.findMany({ where: chosenKey ? { key: chosenKey } : {}, orderBy: { createdAt: "desc" }, take: 20 }),
  ]), [[], []] as const);
  const changed = new Map(overrides.map((item) => [item.key, item]));
  const labels = labelList.map((label) => ({ key: labelKey(label.py, label.en), original: label, now: changed.get(labelKey(label.py, label.en)) ?? label }));
  const chosen = labels.find((label) => label.key === chosenKey);
  const words = plain(query);
  const found = words ? labels.filter(({ original, now }) => plain(`${now.py} ${now.en} ${original.py} ${original.en}`).includes(words)) : [];

  return (
    <section className="stack-page">
      <PageHeader back={chosen ? "/admin/labels" : "/admin"} title={{ py: "Biāoqiān", en: "Labels" }} help={{ py: "Gǎi yìngyòng lǐ de pīnyīn hé yīngwén", en: "Correct the pinyin or English of any label." }} />

      {chosen ? (
        <div className="card form-stack">
          <LabelForm key={`${chosen.now.py}|${chosen.now.en}`} labelKey={chosen.key} py={chosen.now.py} en={chosen.now.en} />
          <Help label={{ py: `Yuánlái: ${chosen.original.py}`, en: `In the code: ${chosen.original.en}` }} />
        </div>
      ) : (
        <>
          <Help label={{ py: "Sōusuǒ yí gè cí, bù xūyào shēngdiào", en: "Search a word in pinyin or English. Tone marks are not needed." }} />
          <form className="form-field">
            <input name="q" defaultValue={query} maxLength={100} aria-label="Search labels" placeholder="Lìrú — For example: save" />
            <button className="button"><Bi label={{ py: "Sōusuǒ", en: "Search" }} reportable={false} /></button>
          </form>
          {query && <Help label={{ py: `Zhǎodào ${found.length} gè`, en: `${found.length} found${found.length > MAX_RESULTS ? `, the first ${MAX_RESULTS} are shown` : ""}.` }} />}
          {found.slice(0, MAX_RESULTS).map(({ key, now }) => (
            <div key={key} className="card admin-row">
              <div><Pinyin text={now.py} reportable={false} /><p>{now.en}</p></div>
              <Link href={`/admin/labels?key=${encodeURIComponent(key)}`} className="button"><Bi label={{ py: "Gǎi", en: "Change" }} reportable={false} /></Link>
            </div>
          ))}
        </>
      )}

      <h2><Bi label={{ py: "Zuìjìn de xiūgǎi", en: "Recent changes" }} /></h2>
      {changes.length === 0 && <Help label={{ py: "Hái méiyǒu xiūgǎi", en: "No changes yet." }} />}
      {changes.map((change) => (
        <article key={change.id} className="card form-stack">
          <Bi label={timeAgoLabel(change.createdAt)} reportable={false} />
          <Bi label={{ py: "Yǐqián", en: "Before" }} reportable={false} />
          <p>{change.oldPy} / {change.oldEn}</p>
          <Bi label={{ py: "Xiànzài", en: "After" }} reportable={false} />
          <p>{change.newPy} / {change.newEn}</p>
          <UndoLabelButton changeId={change.id} />
        </article>
      ))}
    </section>
  );
}
