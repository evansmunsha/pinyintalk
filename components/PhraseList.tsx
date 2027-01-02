"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { Play } from "lucide-react";
import { deletePhraseAction, updatePhraseAction } from "@/app/actions/phrases";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FollowWords } from "@/components/FollowWords";
import { HintCards } from "@/components/HintCards";
import { Pinyin } from "@/components/Pinyin";
import { PinyinText } from "@/components/PinyinText";
import { PlayButton } from "@/components/PlayButton";
import { ToneTextInput } from "@/components/ToneTextInput";
import { normalizePinyin } from "@/lib/pinyin";
import type { PhraseDTO } from "@/lib/types";
import { T } from "@/lib/ui-text";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";

export function PhraseList({ phrases }: { phrases: PhraseDTO[] }) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [pinyin, setPinyin] = useState("");
  const [meaning, setMeaning] = useState("");
  const [error, setError] = useState("");
  const [, start] = useTransition();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const searchInputId = useId();

  const q = normalizePinyin(query);
  const shown = phrases.filter(
    (p) =>
      !q ||
      normalizePinyin(p.pinyin).includes(q) ||
      p.meaning.toLowerCase().includes(query.toLowerCase())
  );

  function save(id: string) {
    start(async () => {
      const res = await orNetworkError(updatePhraseAction(id, { pinyin, meaning }));
      if (res.ok) setEditing(null);
      else setError(res.error);
    });
  }

  return (
    <>
      {confirmDeleteId && (
        <ConfirmDialog
          title={{ py: "Shānchú duǎnyǔ", en: "Delete phrase" }}
          message={{ py: "Shānchú zhège duǎnyǔ?", en: "Delete this phrase? This cannot be undone." }}
          confirmLabel={{ py: "Shānchú", en: "Delete" }}
          danger
          onConfirm={() => {
            const id = confirmDeleteId;
            setConfirmDeleteId(null);
            start(async () => {
              const result = await orNetworkError(deletePhraseAction(id));
              if (!result.ok) showToast({ type: "error", py: "Chū cuò le", en: result.error });
            });
          }}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}
      {/* Search field */}
      <div className="pt-phrases-search">
        <ToneTextInput
          value={query}
          onChange={setQuery}
          inputProps={{
            id: searchInputId,
            placeholder: "Sōusuǒ — Search pinyin or meaning",
            "aria-label": "Search pinyin or meaning",
            className: "field",
          }}
        />
      </div>

      {/* Phrase grid */}
      {phrases.length === 0 ? (
        <div className="card pt-phrases-empty">
          <Bi label={{ py: "Hái méiyǒu duǎnyǔ", en: "You have no phrases yet" }} />
          <Link href="/onboarding" className="button primary mt-3"><Bi label={{ py: "Tiānjiā dì yī gè duǎnyǔ", en: "Add your first phrase" }} reportable={false} /></Link>
        </div>
      ) : shown.length === 0 ? (
        <div className="card pt-phrases-empty">
          <Bi label={T.noMatch} />
        </div>
      ) : (
        <div className="pt-phrases-grid">
          {shown.map((p) => (
            <article key={p.id} className="card pt-phrase-card">
              {editing === p.id ? (
                /* Edit form inline */
                <div className="pt-phrase-form">
                  <div className="pt-phrase-field">
                    <label htmlFor={`phrase-pinyin-${p.id}`}>
                      <Bi label={T.phraseInPinyin} align="start" />
                    </label>
                    <ToneTextInput
                      value={pinyin}
                      onChange={setPinyin}
                      inputProps={{
                        id: `phrase-pinyin-${p.id}`,
                        className: "field",
                      }}
                    />
                  </div>
                  <div className="pt-phrase-field">
                    <label htmlFor={`phrase-meaning-${p.id}`}>
                      <Bi label={T.meaning} align="start" />
                    </label>
                    <ToneTextInput
                      value={meaning}
                      onChange={setMeaning}
                      inputProps={{
                        id: `phrase-meaning-${p.id}`,
                        className: "field",
                      }}
                    />
                  </div>
                  <ErrorBox message={error} />
                  <div className="pt-phrase-form-actions">
                    <button
                      onClick={() => save(p.id)}
                      className="button primary"
                    >
                      <Bi label={T.save} reportable={false} />
                    </button>
                    <button
                      onClick={() => setEditing(null)}
                      className="button"
                    >
                      <Bi label={T.cancel} reportable={false} />
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Card top: play + phrase + actions */}
                  <div className="pt-phrase-card-top">
                    <PlayButton
                      text={p.speechText ?? p.pinyin}
                      label={`Play ${p.pinyin}`}
                      className="button pt-phrase-play"
                      follow={`phrase:${p.id}`}
                    >
                      <Play size={16} fill="currentColor" aria-hidden="true" />
                    </PlayButton>
                    <div className="pt-phrase-heading">
                      <FollowWords id={`phrase:${p.id}`}>
                        <Pinyin
                          text={p.pinyin}
                          reportText={`${p.pinyin}\n${p.meaning}`}
                          words
                        />
                      </FollowWords>
                      <p className="pt-phrase-meaning"><PinyinText text={p.meaning} /></p>
                    </div>
                    <div className="pt-phrase-actions">
                      <button
                        onClick={() => {
                          setEditing(p.id);
                          setPinyin(p.pinyin);
                          setMeaning(p.meaning);
                          setError("");
                        }}
                        className="button"
                        aria-label={`Edit ${p.pinyin}`}
                      >
                        <Bi label={T.edit} reportable={false} />
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(p.id)}
                        className="button"
                        aria-label={`Delete ${p.pinyin}`}
                      >
                        <Bi label={T.delete} reportable={false} />
                      </button>
                    </div>
                  </div>
                  {/* Hint cards */}
                  <HintCards pinyin={p.pinyin} />
                  {/* Note */}
                  {p.note && (
                    <div className="pt-phrase-note">
                      <Bi
                        label={{ py: "Bǐjì", en: "Note" }}
                        className="pair--small"
                      />
                      <p>{p.note}</p>
                    </div>
                  )}
                </>
              )}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
