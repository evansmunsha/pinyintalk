"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { saveTeacherProfileAction } from "@/app/actions/teacher";
import { Bi, ErrorBox } from "@/components/Bi";
import { CheckField, ChoiceField, ToneField } from "@/components/FormParts";
import { ProfilePictureInput } from "@/components/ProfilePictureInput";
import { TeacherVideoInput } from "@/components/TeacherVideoInput";
import { ToneTextInput } from "@/components/ToneTextInput";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { BIO_MAX, BIO_MIN, COUNTRIES, LANGUAGE_LEVELS, TEACHER_LEVELS, TEACHER_TOPICS, type TeacherFormValues } from "@/lib/teacher-options";

// The same hint under both country lists. People choose from a list, so nobody can type a street.
const PLACE_HINT = "Country or city only. Never your home address.";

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
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [years, setYears] = useState(initial.yearsTeaching ? String(initial.yearsTeaching) : "");
  const [videoBusy, setVideoBusy] = useState(false);
  const [error, setError] = useState("");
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
      // The person stays on this page. The status card at the top says what happens next.
      showToast({ type: "success", ...(teaching
        ? { py: "Bǎocún le", en: "Saved. Learners can see your changes now. A new country waits for the admin." }
        : { py: "Xièxie nǐ de shēnqǐng!", en: "Sent. The admin will read it. The answer comes to your notifications." }) });
      router.refresh();
      window.scrollTo({ top: 0 });
    });
  }

  return (
    <form onSubmit={submit} className="card form-stack">
      <div className="form-field">
        <Bi label={{ py: "Nǐ de zhàopiàn", en: "Your photo" }} reportable={false} />
        <ProfilePictureInput name={form.displayName || "?"} imageUrl={imageUrl} />
        <p className="form-help">Example: a clear photo of your face, only you in it.</p>
      </div>
      <ToneField label={{ py: "Nǐ de míngzi", en: "Your name, as learners will see it" }} value={form.displayName} onChange={(value) => set("displayName", value)} min={2} max={60} required help="Example: Wáng Měilì" />
      <div className="form-field">
        <label htmlFor={countryId}><Bi label={{ py: "Nǐ de guójiā", en: "The country you come from" }} reportable={false} /></label>
        <select id={countryId} required value={form.country} onChange={(event) => set("country", event.target.value)}>
          <option value="">Choose…</option>
          {COUNTRIES.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
        </select>
        <p className="form-help">Example: China. {PLACE_HINT}</p>
      </div>
      <div className="form-field">
        <label htmlFor={livingId}><Bi label={{ py: "Nǐ xiànzài zhù de guójiā", en: "The country you live in now (optional)" }} reportable={false} /></label>
        <select id={livingId} value={form.livingIn} onChange={(event) => set("livingIn", event.target.value)}>
          <option value="">Do not show</option>
          {COUNTRIES.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
        </select>
        <p className="form-help">Example: Zambia. {PLACE_HINT}</p>
      </div>

      <fieldset className="form-field">
        <legend><Bi label={{ py: "Nǐ shuō de yǔyán", en: "Languages you speak" }} reportable={false} /></legend>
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
        <p className="form-help">Example: Mandarin, Native. Then add English, Good.</p>
        {form.languages.length < 8 && (
          <button type="button" className="button" onClick={() => set("languages", [...form.languages, { name: "", level: "good" }])}>
            <Plus size={16} aria-hidden="true" /><Bi label={{ py: "Jiā yì zhǒng yǔyán", en: "Add a language" }} reportable={false} />
          </button>
        )}
      </fieldset>
      <CheckField checked={form.nativeMandarin} onChange={(value) => set("nativeMandarin", value)}>
        <Bi label={{ py: "Wǒ de mǔyǔ shì Pǔtōnghuà", en: "Mandarin is my first language" }} reportable={false} />
      </CheckField>
      <ToneField label={{ py: "Guānyú nǐ", en: "About you and your lessons" }} value={form.bio} onChange={(value) => set("bio", value)} min={BIO_MIN} max={BIO_MAX} rows={6} counter required help="Example: I come from Kūnmíng and I have taught Mandarin for three years. My lessons are slow and friendly. We speak a lot, and I help you with the tones." />
      <div className="form-field">
        <label htmlFor={yearsId}><Bi label={{ py: "Jiāoxué niánshù", en: "Years of teaching" }} reportable={false} /></label>
        <input id={yearsId} type="number" inputMode="numeric" min={0} max={70} required value={years} onChange={(event) => setYears(event.target.value)} />
        <p className="form-help">Example: 3. Write 0 if you are new.</p>
      </div>
      <ChoiceField label={{ py: "Nǐ jiāo de nèiróng", en: "What you teach" }} options={TEACHER_TOPICS} value={form.topics} onChange={(value) => set("topics", value)} help="Example: Speaking and Tones. Choose one or more." />
      <ChoiceField label={{ py: "Nǐ jiāo de shuǐpíng", en: "Levels you teach" }} options={TEACHER_LEVELS} value={form.levelsTaught} onChange={(value) => set("levelsTaught", value)} help="Example: Beginner. Choose one or more." />
      {videoReady && <TeacherVideoInput userId={userId} value={form.videoPath} onChange={(value) => set("videoPath", value)} onBusy={setVideoBusy} />}
      <div className="form-field">
        <label htmlFor={linkId}><Bi label={{ py: "Nǐ de kèchéng liànjiē", en: "Link to your lessons (optional)" }} reportable={false} /></label>
        <input id={linkId} type="url" inputMode="url" maxLength={300} value={form.lessonUrl} onChange={(event) => set("lessonUrl", event.target.value)} />
        <p className="form-help">Example: https://www.example.com/my-lessons. It must start with https://. Payment happens on your own page, not in Pinyin Talk.</p>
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
