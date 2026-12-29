"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { saveTeacherProfileAction } from "@/app/actions/teacher";
import { Bi, ErrorBox } from "@/components/Bi";
import { CheckField, ChoiceField, ToneField } from "@/components/FormParts";
import { ProfilePictureInput } from "@/components/ProfilePictureInput";
import { TeacherVideoInput } from "@/components/TeacherVideoInput";
import { ToneTextInput } from "@/components/ToneTextInput";
import { orNetworkError } from "@/lib/safe-action";
import { BIO_MAX, BIO_MIN, COUNTRIES, LANGUAGE_LEVELS, TEACHER_LEVELS, TEACHER_TOPICS, type TeacherFormValues } from "@/lib/teacher-options";

// The teacher application. Approved teachers use the same form to change their answers.
export function TeacherProfileForm({ userId, imageUrl, initial, teaching, videoReady }: {
  userId: string;
  imageUrl: string | null;
  initial: TeacherFormValues;
  /** True for someone who already teaches. */
  teaching: boolean;
  /** False while the video store is not connected, and for people who already teach. The video part is then hidden. */
  videoReady: boolean;
}) {
  const [form, setForm] = useState(initial);
  const [years, setYears] = useState(initial.yearsTeaching ? String(initial.yearsTeaching) : "");
  const [videoBusy, setVideoBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const countryId = useId();
  const livingId = useId();
  const yearsId = useId();
  const linkId = useId();
  const set = <K extends keyof TeacherFormValues>(key: K, value: TeacherFormValues[K]) => setForm((old) => ({ ...old, [key]: value }));
  const setLanguage = (index: number, change: Partial<TeacherFormValues["languages"][number]>) =>
    set("languages", form.languages.map((item, i) => (i === index ? { ...item, ...change } : item)));

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    start(async () => {
      const result = await orNetworkError(saveTeacherProfileAction({ ...form, yearsTeaching: Number(years || 0) }));
      if (!result.ok) return setError(result.error);
      setDone(true);
      window.scrollTo({ top: 0 });
    });
  }

  if (done) {
    return (
      <div className="card form-stack" role="status">
        <Bi label={teaching ? { py: "Bǎocún le", en: "Saved" } : { py: "Xièxie nǐ de shēnqǐng!", en: "Thank you for applying!" }} reportable={false} />
        <p>{teaching
          ? "Learners can see your changes now. A new country is shown after the admin checks it."
          : "The admin will read your answers. You will find the answer under Notifications on your Me page."}</p>
        <Link href={teaching ? `/people/${userId}` : "/community"} className="button primary"><Bi label={{ py: "Jìxù", en: "Continue" }} reportable={false} /></Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card form-stack">
      <div className="form-field">
        <Bi label={{ py: "Nǐ de zhàopiàn", en: "A clear photo of your face" }} reportable={false} />
        <ProfilePictureInput name={form.displayName || "?"} imageUrl={imageUrl} />
      </div>
      <ToneField label={{ py: "Xiǎnshì de míngzi", en: "Name learners will see" }} value={form.displayName} onChange={(value) => set("displayName", value)} min={2} max={60} required />
      <div className="form-field">
        <label htmlFor={countryId}><Bi label={{ py: "Nǐ láizì nǎge guójiā?", en: "Your country" }} reportable={false} /></label>
        <select id={countryId} required value={form.country} onChange={(event) => set("country", event.target.value)}>
          <option value="">Choose…</option>
          {COUNTRIES.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
        </select>
      </div>
      <div className="form-field">
        <label htmlFor={livingId}><Bi label={{ py: "Nǐ zhù zài nǎge guójiā?", en: "Where you live now (optional)" }} reportable={false} /></label>
        <select id={livingId} value={form.livingIn} onChange={(event) => set("livingIn", event.target.value)}>
          <option value="">Same, or do not show</option>
          {COUNTRIES.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
        </select>
      </div>

      <fieldset className="form-field">
        <legend><Bi label={{ py: "Nǐ huì shuō shénme yǔyán?", en: "Languages you speak" }} reportable={false} /></legend>
        {form.languages.map((language, index) => (
          <div key={index} className="form-language">
            <ToneTextInput value={language.name} onChange={(name) => setLanguage(index, { name })} inputProps={{ "aria-label": `Language ${index + 1}`, required: true, maxLength: 40, placeholder: "English" }} />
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
        {form.languages.length < 8 && (
          <button type="button" className="button" onClick={() => set("languages", [...form.languages, { name: "", level: "good" }])}>
            <Plus size={16} aria-hidden="true" /><Bi label={{ py: "Jiā yì zhǒng yǔyán", en: "Add a language" }} reportable={false} />
          </button>
        )}
      </fieldset>
      <CheckField checked={form.nativeMandarin} onChange={(value) => set("nativeMandarin", value)}>
        <Bi label={{ py: "Wǒ de mǔyǔ shì Pǔtōnghuà", en: "Mandarin is my native language" }} reportable={false} />
      </CheckField>
      <ToneField label={{ py: "Jièshào nǐ zìjǐ", en: "About you and how you teach" }} value={form.bio} onChange={(value) => set("bio", value)} min={BIO_MIN} max={BIO_MAX} rows={6} counter required />
      <div className="form-field">
        <label htmlFor={yearsId}><Bi label={{ py: "Nǐ jiāo le jǐ nián?", en: "Years of teaching" }} reportable={false} /></label>
        <input id={yearsId} type="number" inputMode="numeric" min={0} max={70} required value={years} onChange={(event) => setYears(event.target.value)} />
      </div>
      <ChoiceField label={{ py: "Nǐ jiāo shénme?", en: "What you teach" }} options={TEACHER_TOPICS} value={form.topics} onChange={(value) => set("topics", value)} />
      <ChoiceField label={{ py: "Nǐ jiāo shénme shuǐpíng?", en: "Levels you teach" }} options={TEACHER_LEVELS} value={form.levelsTaught} onChange={(value) => set("levelsTaught", value)} />
      {videoReady && <TeacherVideoInput userId={userId} value={form.videoPath} onChange={(value) => set("videoPath", value)} onBusy={setVideoBusy} />}
      <div className="form-field">
        <label htmlFor={linkId}><Bi label={{ py: "Fùfèi kèchéng liànjiē", en: "Link to your paid lessons (optional)" }} reportable={false} /></label>
        <input id={linkId} type="url" inputMode="url" maxLength={300} placeholder="https://" value={form.lessonUrl} onChange={(event) => set("lessonUrl", event.target.value)} />
        <p className="form-help">It must start with https://. Payment happens on your own page, not in Pinyin Talk.</p>
      </div>
      <CheckField checked={form.agreed} onChange={(value) => set("agreed", value)}>
        <Bi label={{ py: "Wǒ tóngyì guīzé", en: "I agree to the community rules, and my answers are true" }} reportable={false} />
        <Link href="/legal/community-rules" target="_blank" className="form-link">Read the rules</Link>
      </CheckField>
      <ErrorBox message={error} />
      <button type="submit" className="button primary" disabled={pending || videoBusy}>
        <Bi label={pending ? { py: "Zhèngzài fāsòng…", en: "Sending…" } : teaching ? { py: "Bǎocún", en: "Save" } : { py: "Tíjiāo shēnqǐng", en: "Send application" }} reportable={false} />
      </button>
    </form>
  );
}
