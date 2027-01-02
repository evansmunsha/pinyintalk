"use client";

import { useState, useTransition } from "react";
import { Volume2 } from "lucide-react";
import { addLessonPhrasesAction } from "@/app/actions/learn";
import { Bi, ErrorBox } from "@/components/Bi";
import { FollowWords } from "@/components/FollowWords";
import { HintCards } from "@/components/HintCards";
import { Pinyin } from "@/components/Pinyin";
import { PinyinText } from "@/components/PinyinText";
import { PlayButton } from "@/components/PlayButton";
import type { Vocab } from "@/lib/data/lessons";
import { T, phrasesAdded, type Label } from "@/lib/ui-text";
import { orNetworkError } from "@/lib/safe-action";

// Vocabulary of one lesson. Each phrase plays with Mei's voice and shows its hint cards.
export function LessonVocab({ lessonId, vocabulary }: { lessonId: string; vocabulary: Vocab[] }) {
  const [done, setDone] = useState<Label | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function addAll() {
    setError("");
    start(async () => {
      const res = await orNetworkError(addLessonPhrasesAction(lessonId));
      if (res.ok) setDone(phrasesAdded(res.added));
      else setError(res.error);
    });
  }

  return (
    <section className="pt-detail-section" aria-labelledby="vocabulary-title">
      <div className="pt-detail-heading pt-detail-heading-wrap">
        <h2 id="vocabulary-title"><Bi label={T.vocabulary} align="start" /></h2>
        <button
          type="button"
          onClick={addAll}
          disabled={pending || !!done}
          className="button primary pt-vocabulary-add-all"
        >
          <Bi label={done ?? T.addAllPhrases} reportable={false} />
        </button>
      </div>
      <div className="pt-vocabulary-list">
        {vocabulary.map((v) => (
          <article key={v.pinyin} className="pt-vocabulary-row">
            <div className="pt-vocabulary-main">
              <PlayButton
                className="pt-vocabulary-play"
                text={v.speech}
                follow={`word:${v.pinyin}`}
                label={`Play ${v.pinyin}`}
              >
                <Volume2 size={18} aria-hidden="true" />
              </PlayButton>
              <div className="pt-vocabulary-copy">
                <p className="pt-vocabulary-pinyin">
                  <FollowWords id={`word:${v.pinyin}`}><Pinyin text={v.pinyin} reportText={`${v.pinyin}\n${v.meaning}`} words /></FollowWords>
                </p>
                <p className="pt-vocabulary-meaning"><PinyinText text={v.meaning} /></p>
                <HintCards pinyin={v.pinyin} />
              </div>
            </div>
          </article>
        ))}
      </div>
      <ErrorBox message={error} />
    </section>
  );
}
