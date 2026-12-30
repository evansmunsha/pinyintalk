"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { BadgeCheck, ChevronDown, LoaderCircle, Trash2, Volume2 } from "lucide-react";
import { deleteSayItAction } from "@/app/actions/say-it";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Pinyin } from "@/components/Pinyin";
import { SayWords } from "@/components/SayWords";
import { VoiceProblem } from "@/components/VoiceProblem";
import { orNetworkError } from "@/lib/safe-action";
import { SAY_LANGUAGES, sayVoice, type SayEntry } from "@/lib/say-it";
import { T } from "@/lib/ui-text";
import { useMeiVoice } from "@/lib/useMeiVoice";

const DELETE_ALL = { py: "Quánbù shānchú", en: "Delete all" };

// The tab "Say it" in History. A tap opens every word with its meaning, and Hear Mei.
export function SayItHistory({ entries }: { entries: SayEntry[] }) {
  const router = useRouter();
  const voice = useMeiVoice();
  const [open, setOpen] = useState<string | null>(null);
  const [asking, setAsking] = useState<string | "all" | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function remove(what: string) {
    setAsking(null);
    setError("");
    voice.stop();
    start(async () => {
      const result = await orNetworkError(deleteSayItAction(what === "all" ? undefined : what));
      if (!result.ok) return setError(result.error);
      router.refresh();
    });
  }

  return (
    <>
      <div className="form-actions justify-end">
        <button type="button" className="button danger" disabled={pending} onClick={() => setAsking("all")}><Trash2 size={18} aria-hidden="true" /><Bi label={DELETE_ALL} reportable={false} /></button>
      </div>
      <ErrorBox message={error} />
      <ul className="pt-history-list say-list" aria-label="What you said">
        {entries.map((entry) => {
          const isOpen = open === entry.id;
          return (
            <li key={entry.id} className="pt-history-card">
              <span className="pt-history-meta">
                <Bi label={entry.time} reportable={false} />
                <span className="say-entry-side">
                  <Bi label={SAY_LANGUAGES[entry.language]} align="end" reportable={false} />
                  <button type="button" className="app-icon-button" aria-label="Delete this sentence" title="Delete" disabled={pending} onClick={() => setAsking(entry.id)}><Trash2 size={18} aria-hidden="true" /></button>
                </span>
              </span>
              <button type="button" className="say-entry" aria-expanded={isOpen} onClick={() => { voice.stop(); setOpen(isOpen ? null : entry.id); }}>
                <span>
                  {entry.language === "zh" && <Pinyin text={entry.words.map((word) => word.py).join(" ")} reportable={false} />}
                  {entry.english && <span className="say-entry-english">{entry.english}</span>}
                </span>
                <ChevronDown size={18} aria-hidden="true" />
              </button>
              {entry.checked && <span className="say-checked say-small"><BadgeCheck size={16} aria-hidden="true" /><Bi label={{ py: "Mei jiǎnchá guo le", en: "Checked by Mei" }} reportable={false} /></span>}
              {isOpen && (
                <>
                  {entry.language === "zh" && <SayWords words={entry.words} />}
                  <button type="button" className="button self-start" aria-busy={voice.loading} onClick={() => void voice.play([sayVoice(entry)])}>{voice.loading ? <LoaderCircle size={18} className="spin" aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}<Bi label={T.hearMei} reportable={false} /></button>
                  <VoiceProblem voice={voice} />
                </>
              )}
            </li>
          );
        })}
      </ul>
      {asking && (
        <ConfirmDialog
          title={asking === "all" ? DELETE_ALL : { py: "Shānchú zhè jù huà", en: "Delete this sentence" }}
          message={asking === "all" ? { py: "Shānchú suǒyǒu bǎocún de huà?", en: "Delete everything you saved with Say it? This cannot be undone." } : { py: "Shānchú zhè jù huà ma?", en: "Delete this sentence? This cannot be undone." }}
          confirmLabel={{ py: "Shānchú", en: "Delete" }}
          danger
          onConfirm={() => remove(asking)}
          onCancel={() => setAsking(null)}
        />
      )}
    </>
  );
}
