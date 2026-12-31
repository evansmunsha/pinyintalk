"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ChevronDown, Trash2 } from "lucide-react";
import { deleteSayItAction } from "@/app/actions/say-it";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FollowLine, FollowWords } from "@/components/FollowWords";
import { HearMeiButton } from "@/components/HearMeiButton";
import { Pinyin } from "@/components/Pinyin";
import { SayWords } from "@/components/SayWords";
import { VoiceProblem } from "@/components/VoiceProblem";
import { orNetworkError } from "@/lib/safe-action";
import { SAY_LANGUAGES, sayVoiceParts, type SayEntry } from "@/lib/say-it";
import { useMeiVoice } from "@/lib/useMeiVoice";

const DELETE_ALL = { py: "Quánbù shānchú", en: "Delete all" };

// The tab "Say it" in History. A tap opens every word with its meaning, and Hear Mei.
export function SayItHistory({ entries, englishAfter }: { entries: SayEntry[]; /** Settings, Voice: "English after Chinese". */ englishAfter: boolean }) {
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
                  {entry.english && <span className="say-entry-english"><FollowLine id={`said:${entry.id}`}>{entry.english}</FollowLine></span>}
                </span>
                <ChevronDown size={18} aria-hidden="true" />
              </button>
              {isOpen && (
                <>
                  {entry.language === "zh" && <FollowWords id={`said:${entry.id}`}><SayWords words={entry.words} /></FollowWords>}
                  <HearMeiButton voice={voice} parts={sayVoiceParts(entry, englishAfter, `said:${entry.id}`)} className="self-start" />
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
