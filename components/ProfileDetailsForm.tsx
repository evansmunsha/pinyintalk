"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveProfileAction } from "@/app/actions/profile";
import { Bi, ErrorBox } from "@/components/Bi";
import { ToneField } from "@/components/FormParts";
import { ProfilePictureInput } from "@/components/ProfilePictureInput";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { T } from "@/lib/ui-text";

// Picture, names, short text and languages for the public profile.
export function ProfileDetailsForm({ userId, imageUrl, initial }: { userId: string; imageUrl: string | null; initial: { name: string; pinyinName: string; bio: string; languages: string } }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const set = (key: keyof typeof form) => (value: string) => setForm((old) => ({ ...old, [key]: value }));

  function save(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    start(async () => {
      const languages = form.languages.split(",").map((item) => item.trim()).filter(Boolean);
      const result = await orNetworkError(saveProfileAction({ ...form, languages }));
      if (!result.ok) return setError(result.error);
      showToast({ type: "success", py: "Bǎocún le", en: "Saved" });
      router.push(`/people/${userId}`);
    });
  }

  return (
    <form onSubmit={save} className="card form-stack">
      <ProfilePictureInput name={form.name || "?"} imageUrl={imageUrl} />
      <ToneField label={{ py: "Míngzi", en: "Name" }} value={form.name} onChange={set("name")} min={2} max={80} required />
      <ToneField label={{ py: "Pīnyīn míngzi", en: "Your name in pinyin (optional)" }} value={form.pinyinName} onChange={set("pinyinName")} max={60} placeholder="Wáng Měilì" />
      <ToneField label={{ py: "Gèrén jièshào", en: "About you (optional)" }} value={form.bio} onChange={set("bio")} max={600} rows={4} counter />
      <ToneField label={{ py: "Shuō de yǔyán", en: "Languages you speak, with a comma between them" }} value={form.languages} onChange={set("languages")} max={300} placeholder="English, Mandarin" />
      <ErrorBox message={error} />
      <button className="button primary" disabled={pending}><Bi label={pending ? { py: "Zhèngzài bǎocún", en: "Saving…" } : T.save} reportable={false} /></button>
    </form>
  );
}
