"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CircleHelp, Mic } from "lucide-react";
import { Bi, ErrorBox } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { VoiceNoteInput } from "@/components/VoiceNoteInput";
import { postQuestionAction } from "@/app/actions/community";
import { Help } from "@/components/Help";
import { TOPIC_TAGS_ON } from "@/lib/post-topic";
import { showToast } from "@/lib/toast";
import { COMMUNITY_LEVEL_LABELS, HELP, T } from "@/lib/ui-text";
import { useBrowserDraft } from "@/lib/useBrowserDraft";
import { ToneTextInput } from "@/components/ToneTextInput";

// The topics a person may choose. Switched off for now: the buttons show only when TOPIC_TAGS_ON in lib/post-topic.ts is true.
const TOPICS = [
  { value: "beginner", label: COMMUNITY_LEVEL_LABELS.beginner },
  { value: "tones", label: COMMUNITY_LEVEL_LABELS.tones },
  { value: "travel", label: COMMUNITY_LEVEL_LABELS.travel },
] as const;

const HOW_TO_ASK = { py: "Zěnme xiàng dàjiā tíwèn", en: "How to ask the community" };

// The small form for a new community post, with an optional voice note. The styles are under "New post box" in app/globals.css.
export function AskQuestion({ groupId }: { groupId?: string } = {}) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [meaning, setMeaning] = useState("");
  // Nothing is chosen at the start, so a post only gets a topic when the person wants one.
  const [level, setLevel] = useState<"" | (typeof TOPICS)[number]["value"]>("");
  const [error, setError] = useState("");
  const [voiceNote, setVoiceNote] = useState<Blob | null>(null);
  // The recorder takes space only after a tap on the small button.
  const [recorderOpen, setRecorderOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [pending, start] = useTransition();
  const questionInputId = useId();
  const meaningInputId = useId();
  // The words stay in this browser until the post is sent. A voice note cannot be kept.
  // A topic from an old draft is not put back while topics are off, because nobody could see it.
  const draft = useBrowserDraft(`post-${groupId ?? "all"}`, { text, meaning, level }, (old) => { setText(old.text); setMeaning(old.meaning); if (TOPIC_TAGS_ON) setLevel(old.level); });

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
        setRecorderOpen(false);
        showToast({ type: "success", py: "Yǐ fābiǎo", en: "Your question is posted" });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not post your question.");
      }
    });
  }

  return (
    <form onSubmit={submit} className="post-box">
      <div className="post-box-label">
        <label htmlFor={questionInputId}>
          <Bi label={{ py: voiceNote ? "Nǐ shuō de huà" : "Nǐ de wèntí", en: voiceNote ? "What you tried to say (pinyin)" : "Your question (pinyin or English)" }} align="start" reportable={false} />
        </label>
        <button type="button" className="app-icon-button" aria-label={HOW_TO_ASK.en} title={HOW_TO_ASK.en} onClick={() => setHelpOpen(true)}>
          <CircleHelp size={20} aria-hidden="true" />
        </button>
      </div>
      <ToneTextInput
        as="textarea"
        grow
        value={text}
        onChange={setText}
        inputProps={{ id: questionInputId, rows: 2, maxLength: 500, className: "w-full rounded-lg border p-3", style: { background: "var(--post-bg)", borderColor: "var(--post-border)" } }}
      />
      {draft.restored && <Help label={HELP.draftBack} />}
      {TOPIC_TAGS_ON && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Topic, optional">
          {TOPICS.map((l) => (
            // A second tap takes the topic away again.
            <button key={l.value} type="button" aria-pressed={level === l.value} onClick={() => setLevel(level === l.value ? "" : l.value)} className="button">
              <Bi label={l.label} reportable={false} />
            </button>
          ))}
        </div>
      )}
      {/* One row: voice note on the left, Post on the right. The open recorder takes the whole row and Post goes under it. */}
      <div className="post-box-row">
        {recorderOpen ? (
          <VoiceNoteInput
            onChange={setVoiceNote}
            onClose={() => setRecorderOpen(false)}
            help={{ py: "Zuì duō shíwǔ miǎo. Búyào hànzì, búyào gèrén xìnxī.", en: "Up to 15 seconds. No Chinese characters, no personal information." }}
          />
        ) : (
          <button type="button" className="button" onClick={() => setRecorderOpen(true)}>
            <Mic size={18} aria-hidden="true" />
            <Bi label={{ py: "Lù yǔyīn", en: "Record a voice note" }} reportable={false} />
          </button>
        )}
        {voiceNote && (
          <div className="post-box-wide">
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
        <button disabled={pending} className="button primary post-box-send">
          <Bi label={T.post} reportable={false} />
        </button>
      </div>
      <ErrorBox message={error} />
      {helpOpen && (
        <Dialog title={HOW_TO_ASK} onClose={() => setHelpOpen(false)}>
          <Bi label={{ py: "Qǐng yòng pīnyīn huò yīngwén xiěxià nǐ xiǎng qǐngjiào de wèntí.", en: "Write in pinyin or English what you want help with." }} align="start" />
          <Bi label={{ py: "Xiě shàng nà jù huà hé nǐ de wèntí. Lìzi: “Nǐ hǎo ma? Zhèlǐ de ma shì shénme yìsi?”", en: "Include the phrase and your question. Example: “Nǐ hǎo ma? What does ma mean here?”" }} align="start" />
        </Dialog>
      )}
    </form>
  );
}
