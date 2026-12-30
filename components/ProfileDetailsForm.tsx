"use client";

import { useState, useTransition } from "react";
import { saveProfileAction } from "@/app/actions/profile";
import { Bi, ErrorBox } from "@/components/Bi";
import { ToneField } from "@/components/FormParts";
import { Help } from "@/components/Help";
import { ProfilePictureInput } from "@/components/ProfilePictureInput";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { useBrowserDraft } from "@/lib/useBrowserDraft";
import { HELP, T } from "@/lib/ui-text";

// Picture, names, short text and languages for the public profile.
// After saving, the person stays on the page.
export function ProfileDetailsForm({ imageUrl, initial }: { imageUrl: string | null; initial: { name: string; pinyinName: string; bio: string; languages: string } }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  // Changes that are not saved yet stay in this browser.
  const draft = useBrowserDraft("profile", form, setForm);
  const set = (key: keyof typeof form) => (value: string) => setForm((old) => ({ ...old, [key]: value }));

  function save(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    start(async () => {
      const languages = form.languages.split(",").map((item) => item.trim()).filter(Boolean);
      const result = await orNetworkError(saveProfileAction({ ...form, languages }));
      if (!result.ok) return setError(result.error);
      draft.saved();
      if ("locked" in result && result.locked) return window.location.assign("/locked");
      showToast({ type: "success", py: "Bǎocún le", en: "Saved. Other people see it now." });
    });
  }

  return (
    <form onSubmit={save} className="card form-stack">
      <div className="form-field">
        <ProfilePictureInput name={form.name || "?"} imageUrl={imageUrl} />
        <Help label={HELP.teacherPhoto} />
      </div>
      <ToneField label={{ py: "Míngzi", en: "Name" }} value={form.name} onChange={set("name")} min={2} max={80} required />
      <ToneField label={{ py: "Pīnyīn míngzi", en: "Your name in pinyin (optional)" }} value={form.pinyinName} onChange={set("pinyinName")} max={60} help={HELP.teacherName} />
      <div className="form-field">
        <Help label={HELP.aboutEverybody} />
        <ToneField label={{ py: "Gèrén jièshào", en: "About you (optional)" }} value={form.bio} onChange={set("bio")} max={600} rows={4} counter />
      </div>
      <ToneField label={{ py: "Shuō de yǔyán", en: "Languages you speak" }} value={form.languages} onChange={set("languages")} max={300} help={HELP.languagesComma} />
      {draft.restored && <Help label={HELP.profileDraft} />}
      <ErrorBox message={error} />
      <button className="button primary" disabled={pending}><Bi label={pending ? { py: "Zhèngzài bǎocún", en: "Saving…" } : T.save} reportable={false} /></button>
    </form>
  );
}
