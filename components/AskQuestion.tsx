"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bi, ErrorBox } from "@/components/Bi";
import { VoiceNoteInput } from "@/components/VoiceNoteInput";
import { postQuestionAction } from "@/app/actions/community";
import { Help } from "@/components/Help";
import { showToast } from "@/lib/toast";
import { HELP, T } from "@/lib/ui-text";
import { useBrowserDraft } from "@/lib/useBrowserDraft";
import { ToneTextInput } from "@/components/ToneTextInput";

// The topics a person may choose. How they are saved and shown is in lib/post-topic.ts.
const TOPICS = [
  { value: "beginner", label: T.beginner },
  { value: "tones", label: T.tones },
  { value: "travel", label: T.travel },
] as const;

// The form for a new community post, with an optional voice note and an optional topic.
export function AskQuestion({ groupId }: { groupId?: string } = {}) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [meaning, setMeaning] = useState("");
  // Nothing is chosen at the start, so a post only gets a topic when the person wants one.
  const [level, setLevel] = useState<"" | (typeof TOPICS)[number]["value"]>("");
  const [error, setError] = useState("");
  const [voiceNote, setVoiceNote] = useState<Blob | null>(null);
  const [voiceInputKey, setVoiceInputKey] = useState(0);
  const [pending, start] = useTransition();
  const questionInputId = useId();
  const meaningInputId = useId();
  // The words stay in this browser until the post is sent. A voice note cannot be kept.
  const draft = useBrowserDraft(`post-${groupId ?? "all"}`, { text, meaning, level }, (old) => { setText(old.text); setMeaning(old.meaning); setLevel(old.level); });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    start(async () => {
      try {
        if (voiceNote) {
          const form = new FormData();
          form.append("text", text);
          form.append("meaning", meaning);
          form.append("level", level);
          if (groupId) form.append("groupId", groupId);
          form.append("audio", voiceNote, "voice-note.wav");
          const response = await fetch("/api/community/questions", { method: "POST", body: form });
          const result = (await response.json()) as { error?: string };
          if (!response.ok) throw new Error(result.error ?? "Could not post your question.");
          router.refresh();
        } else {
          const result = await postQuestionAction({ text, level, ...(groupId ? { groupId } : {}) });
          if (!result.ok) throw new Error(result.error);
          router.refresh();
        }
        setText("");
        setMeaning("");
        setLevel("");
        setVoiceNote(null);
        setVoiceInputKey((key) => key + 1);
        showToast({ type: "success", py: "Yǐ fābiǎo", en: "Your question is posted" });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not post your question.");
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-3 bg-white p-4 shadow-sm" style={{ borderRadius: "8px" }}>
      <details className="ask-help">
        <summary><Bi label={{ py: "Zěnme xiàng dàjiā tíwèn", en: "How to ask the community" }} reportable={false} /></summary>
        <p><Bi label={{ py: "Qǐng yòng pīnyīn huò yīngwén xiěxià nǐ xiǎng qǐngjiào de wèntí.", en: "Write in pinyin or English what you want help with." }} align="start" /></p>
        <p><Bi label={{ py: "Xiě shàng nà jù huà hé nǐ de wèntí. Lìzi: “Nǐ hǎo ma? Zhèlǐ de ma shì shénme yìsi?”", en: "Include the phrase and your question. Example: “Nǐ hǎo ma? What does ma mean here?”" }} align="start" /></p>
        <p><Bi label={{ py: "Yě kěyǐ lù yí duàn duǎn yǔyīn. Qǐng bùyào tiánxiě hànzì huò gèrén xìnxī.", en: "You can also record a short voice note. Please do not include Chinese characters or personal information." }} align="start" /></p>
      </details>
      <div className="block">
        <label htmlFor={questionInputId}>
          <Bi label={{ py: voiceNote ? "Nǐ shuō de huà" : "Nǐ de wèntí", en: voiceNote ? "What you tried to say (pinyin)" : "Your question (pinyin or English)" }} align="start" className="mb-1" />
        </label>
        <ToneTextInput
          as="textarea"
          value={text}
          onChange={setText}
          inputProps={{ id: questionInputId, rows: 3, maxLength: 500, placeholder: "Pīnyīn huò Yīngwén — Pinyin or English", className: "w-full rounded-lg border p-3 text-section", style: { background: "var(--post-bg)", borderColor: "var(--post-border)" } }}
        />
      </div>
      {draft.restored && <Help label={HELP.draftBack} />}
      <VoiceNoteInput key={voiceInputKey} onChange={setVoiceNote} />
      {voiceNote && (
        <div className="block">
          <label htmlFor={meaningInputId}>
            <Bi label={{ py: "Yīngwén yìsi", en: "Meaning in English" }} align="start" className="mb-1" />
          </label>
          <ToneTextInput
            as="textarea"
            value={meaning}
            onChange={setMeaning}
            inputProps={{ id: meaningInputId, required: true, rows: 2, maxLength: 300, className: "w-full rounded-lg border p-3", style: { background: "var(--post-bg)", borderColor: "var(--post-border)" } }}
          />
        </div>
      )}
      <Bi label={{ py: "Zhǔtí (kě xuǎn)", en: "Topic (optional)" }} align="start" reportable={false} />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Topic, optional">
        {TOPICS.map((l) => (
          // A second tap takes the topic away again.
          <button key={l.value} type="button" aria-pressed={level === l.value} onClick={() => setLevel(level === l.value ? "" : l.value)}
            className={`min-h-11 border px-4 ${level === l.value ? "border-teal-600 bg-teal-50 text-teal-800" : "border-stone-300"}`}
            style={{ borderRadius: "8px" }}>
            <Bi label={l.label} reportable={false} />
          </button>
        ))}
      </div>
      <ErrorBox message={error} />
      <button disabled={pending} className="min-h-12 w-full bg-teal-600 text-section text-white disabled:opacity-60" style={{ borderRadius: "8px" }}>
        <Bi label={T.post} />
      </button>
    </form>
  );
}
