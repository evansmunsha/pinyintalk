"use client";

import Link from "next/link";
import { useEffect, useId, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { saveTeacherProfileAction } from "@/app/actions/teacher";
import { Bi, ErrorBox } from "@/components/Bi";
import { CheckField, ChoiceField, ToneField } from "@/components/FormParts";
import { ProfilePictureInput } from "@/components/ProfilePictureInput";
import { TeacherVideoInput } from "@/components/TeacherVideoInput";
import { ToneTextInput } from "@/components/ToneTextInput";
import { Help } from "@/components/Help";
import { timeAgoLabel } from "@/lib/dates";
import { closeHere } from "@/lib/useClosed";
import { useTeacherDraft } from "@/lib/useTeacherDraft";
import { HELP, type Label } from "@/lib/ui-text";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { BIO_MAX, BIO_MIN, COUNTRIES, LANGUAGE_LEVELS, TEACHER_LEVELS, TEACHER_TOPICS, type TeacherFormValues } from "@/lib/teacher-options";

// The teacher form. It reads like a résumé: who you are, languages, experience, about you, lesson link, video and rules.
// New people send it as an application. Teachers use the same form to change their answers. The admin's answers are public at once.
// Everything typed here is kept as a draft on the server (lib/useTeacherDraft.ts), so nobody loses work.
export function TeacherProfileForm({ userId, name, imageUrl, initial, mode, videoReady, draft }: {
  userId: string;
  /** The name under Edit profile. It is the same everywhere. */
  name: string;
  imageUrl: string | null;
  initial: TeacherFormValues;
  /** "apply" is a new person. "teacher" and "admin" change a profile that is already theirs. */
  mode: "apply" | "teacher" | "admin";
  /** False while the video store is not connected, and for teachers and the admin. The video part is then hidden. */
  videoReady: boolean;
  /** ready is false before the database push. savedAt is empty when there is no draft. */
  draft: { ready: boolean; savedAt: string | null };
}) {
  const router = useRouter();
  const applying = mode === "apply";
  const [form, setForm] = useState(initial);
  const [years, setYears] = useState(initial.yearsTeaching ? String(initial.yearsTeaching) : "");
  const [videoBusy, setVideoBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const countryId = useId();
  const livingId = useId();
  const yearsId = useId();
  const linkId = useId();
  const { videoPath, ...answers } = form;
  const saver = useTeacherDraft({ enabled: draft.ready, answers: { ...answers, yearsTeaching: years }, startAt: draft.savedAt ? new Date(draft.savedAt) : null });
  const set = <K extends keyof TeacherFormValues>(key: K, value: TeacherFormValues[K]) => setForm((old) => ({ ...old, [key]: value }));
  const setLanguage = (index: number, change: Partial<TeacherFormValues["languages"][number]>) =>
    set("languages", form.languages.map((item, i) => (i === index ? { ...item, ...change } : item)));

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    start(async () => {
      await saver.pause();
      const result = await orNetworkError(saveTeacherProfileAction({ ...form, yearsTeaching: Number(years || 0) }));
      if (!result.ok) {
        // Not sent, so the draft is kept up to date again.
        saver.resume();
        return setError(result.error);
      }
      saver.finish();
      // The person stays on this page. The status card at the top says what happens next.
      showToast({ type: "success", ...(applying ? { py: "Xièxie nǐ de shēnqǐng!", en: "Sent. The admin will read it. The answer comes to the bell." } : { py: "Bǎocún le", en: "Saved. Learners can see it now." }) });
      if (!applying) {
        // The teacher knows this page now, so the welcome card is finished.
        closeHere("teacher-welcome");
        saver.resume();
      }
      router.refresh();
      window.scrollTo({ top: 0 });
    });
  }

  return (
    <form onSubmit={submit} className="card form-stack resume-form">
      {draft.ready && <DraftLine savedAt={saver.savedAt} failed={saver.failed} published={!applying} />}

      <Part title={{ py: "Nǐ shì shéi", en: "Who you are" }}>
        <div className="form-field">
          <Bi label={{ py: "Nǐ de zhàopiàn", en: "Your photo" }} reportable={false} />
          <ProfilePictureInput name={name || "?"} imageUrl={imageUrl} />
          <Help label={HELP.teacherPhoto} />
        </div>
        {/* A person has one name in the whole app. It is changed in one place only. */}
        <div className="form-field">
          <Bi label={{ py: "Nǐ de míngzi", en: "Your name" }} reportable={false} />
          <strong>{name}</strong>
          <Link href="/me/settings/profile" className="form-link"><Bi label={HELP.oneName} reportable={false} /></Link>
        </div>
        <div className="form-field">
          <label htmlFor={countryId}><Bi label={{ py: "Nǐ láizì nǎge guójiā", en: "The country you come from" }} reportable={false} /></label>
          <select id={countryId} required value={form.country} onChange={(event) => set("country", event.target.value)}>
            <option value="">Xuǎn — Choose</option>
            {COUNTRIES.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
          </select>
          <Help label={HELP.placeOnly} />
        </div>
        <div className="form-field">
          <label htmlFor={livingId}><Bi label={{ py: "Nǐ xiànzài zhù zài nǎge guójiā (kě xuǎn)", en: "The country you live in now (optional)" }} reportable={false} /></label>
          <select id={livingId} value={form.livingIn} onChange={(event) => set("livingIn", event.target.value)}>
            <option value="">Bù xiǎnshì — Do not show</option>
            {COUNTRIES.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
          </select>
          <Help label={HELP.placeOnly} />
        </div>
      </Part>

      <Part title={{ py: "Nǐ shuō de yǔyán", en: "Languages you speak" }}>
        <fieldset className="form-field" aria-label="Languages you speak">
          {form.languages.map((language, index) => (
            <div key={index} className="form-language">
              <ToneTextInput value={language.name} onChange={(name) => setLanguage(index, { name })} inputProps={{ "aria-label": `Language ${index + 1}`, required: true, maxLength: 40 }} />
              <div className="form-actions">
                <select aria-label={`Level of language ${index + 1}`} value={language.level} onChange={(event) => setLanguage(index, { level: event.target.value })}>
                  {Object.entries(LANGUAGE_LEVELS).map(([key, label]) => <option key={key} value={key}>{label.py} — {label.en}</option>)}
                </select>
                {form.languages.length > 1 && (
                  <button type="button" className="app-icon-button app-icon-button--boxed" aria-label={`Remove language ${index + 1}`} onClick={() => set("languages", form.languages.filter((_, i) => i !== index))}>
                    <Trash2 size={18} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          ))}
          <Help label={HELP.teacherLanguages} />
          {form.languages.length < 8 && (
            <button type="button" className="button" onClick={() => set("languages", [...form.languages, { name: "", level: "good" }])}>
              <Plus size={16} aria-hidden="true" /><Bi label={{ py: "Jiā yì zhǒng yǔyán", en: "Add a language" }} reportable={false} />
            </button>
          )}
        </fieldset>
        <CheckField checked={form.nativeMandarin} onChange={(value) => set("nativeMandarin", value)}>
          <Bi label={{ py: "Wǒ de mǔyǔ shì Pǔtōnghuà", en: "Mandarin is my first language" }} reportable={false} />
        </CheckField>
      </Part>

      <Part title={{ py: "Nǐ de jīngyàn", en: "Your experience" }}>
        <div className="form-field">
          <label htmlFor={yearsId}><Bi label={{ py: "Jiāoxué niánshù", en: "Years of teaching" }} reportable={false} /></label>
          <input id={yearsId} type="number" inputMode="numeric" min={0} max={70} required value={years} onChange={(event) => setYears(event.target.value.slice(0, 5))} />
          <Help label={HELP.teacherYears} />
        </div>
        <ChoiceField label={{ py: "Nǐ jiāo shénme", en: "What you teach" }} options={TEACHER_TOPICS} value={form.topics} onChange={(value) => set("topics", value)} help={HELP.chooseMany} />
        <ChoiceField label={{ py: "Nǐ jiāo shénme shuǐpíng", en: "Levels you teach" }} options={TEACHER_LEVELS} value={form.levelsTaught} onChange={(value) => set("levelsTaught", value)} help={HELP.chooseMany} />
      </Part>

      <Part title={{ py: "Guānyú nǐ hé nǐ de kè", en: "About you and how you teach" }} help={HELP.aboutLearners}>
        <ToneField label={{ py: "Jièshào nǐ zìjǐ", en: "Write about yourself" }} value={form.bio} onChange={(value) => set("bio", value)} min={BIO_MIN} max={BIO_MAX} rows={6} counter required help={HELP.teacherBio} />
      </Part>

      <Part title={{ py: "Nǐ de kèchéng liànjiē (kě xuǎn)", en: "Your lesson link (optional)" }}>
        <div className="form-field">
          <input id={linkId} type="url" inputMode="url" aria-label="Your lesson link" maxLength={300} value={form.lessonUrl} onChange={(event) => set("lessonUrl", event.target.value)} />
          <Help label={HELP.lessonLink} />
        </div>
      </Part>

      {videoReady && (
        <Part title={{ py: "Nǐ de shìpín", en: "Your video" }} help={HELP.videoPrivate}>
          <TeacherVideoInput
            userId={userId}
            value={videoPath}
            onBusy={setVideoBusy}
            onChange={(path) => {
              // Kept in the draft at once, so the person never has to upload it again.
              saver.saveVideo(path, videoPath);
              set("videoPath", path);
            }}
          />
        </Part>
      )}

      <Part title={{ py: "Guīzé", en: "The rules" }}>
        <CheckField checked={form.agreed} onChange={(value) => set("agreed", value)}>
          <Bi label={{ py: "Wǒ tóngyì guīzé, wǒ xiě de dōu shì zhēn de", en: "I agree to the rules, and my answers are true" }} reportable={false} />
        </CheckField>
        <Help label={{ py: "Guīzé zài shǒuyè de zuì xiàmian", en: "You can read the Community rules at the bottom of the first page, pinyintalk.com." }} />
      </Part>

      <ErrorBox message={error} />
      <button type="submit" className="button primary" disabled={pending || videoBusy}>
        <Bi label={pending ? { py: "Zhèngzài fāsòng…", en: "Sending…" } : applying ? { py: "Fāsòng wǒ de shēnqǐng", en: "Send my application" } : { py: "Bǎocún", en: "Save" }} reportable={false} />
      </button>
    </form>
  );
}

// One part of the résumé with its heading.
function Part({ title, help, children }: { title: Label; help?: Label; children: ReactNode }) {
  return (
    <section className="form-stack resume-part">
      <div className="resume-part-head">
        <h2><Bi label={title} reportable={false} /></h2>
        {help && <Help label={help} />}
      </div>
      {children}
    </section>
  );
}

// The quiet line "Draft saved, 5 minutes ago". It counts again once a minute.
function DraftLine({ savedAt, failed, published }: { savedAt: Date | null; failed: boolean; published: boolean }) {
  const [, again] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => again((count) => count + 1), 60_000);
    return () => clearInterval(timer);
  }, []);
  if (failed) return <div role="status"><Help label={HELP.draftFailed} /></div>;
  if (!savedAt) return <Help label={HELP.draftStart} />;
  const days = Math.floor((Date.now() - savedAt.getTime()) / 86_400_000);
  const ago = days > 7 ? { py: `${days} tiān qián`, en: `${days} days ago` } : timeAgoLabel(savedAt);
  return (
    <div role="status" suppressHydrationWarning>
      <Help label={{ py: `Cǎogǎo yǐ bǎocún, ${ago.py}`, en: `Draft saved, ${ago.en.toLowerCase()}` }} />
      {published && <Help label={HELP.draftNotPublic} />}
    </div>
  );
}
