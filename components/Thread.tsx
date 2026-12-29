"use client";

import { Fragment } from "react";
import { AudioClip } from "@/components/AudioClip";
import { Bi } from "@/components/Bi";
import { MeiName } from "@/components/MeiThinking";
import { Pinyin } from "@/components/Pinyin";
import { PinyinText } from "@/components/PinyinText";
import { ToneFeedback } from "@/components/ToneFeedback";
import type { ToneFeedback as ToneFeedbackData } from "@/lib/tone-analysis";
import { T } from "@/lib/ui-text";

export type TurnDTO = {
  id: string;
  createdAt: string;
  heardPinyin: string;
  heardEnglish: string;
  toneFeedback?: ToneFeedbackData;
  replyPinyin: string;
  replyEnglish: string;
  hasLearner: boolean;
  hasZh: boolean;
  hasEn: boolean;
  /** The voice of a new answer is still being made. */
  voiceComing?: boolean;
};

const clipUrl = (id: string, kind: "learner" | "zh" | "en") => `/api/files/${id}/${kind}`;

function Time({ iso }: { iso: string }) {
  return (
    <time dateTime={iso} suppressHydrationWarning className="chat-bubble-english self-end">
      {new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
    </time>
  );
}

// Chat view: the learner's voice messages on the right, Mei's replies on the left.
// Every clip plays from saved audio, so replaying never costs anything. The styles are under "Chat with Mei" in app/globals.css.
export function Thread({ turns, onDeleteTurn }: { turns: TurnDTO[]; onDeleteTurn?: (id: string) => void }) {
  return turns.map((t) => (
    <Fragment key={t.id}>
      <div className="chat-bubble chat-bubble--mine">
        {t.hasLearner ? <AudioClip src={clipUrl(t.id, "learner")} label={T.you} /> : <Bi label={T.you} align="start" />}
        {t.heardPinyin && <p><Pinyin text={t.heardPinyin} reportText={t.heardEnglish ? `${t.heardPinyin}\n${t.heardEnglish}` : t.heardPinyin} /></p>}
        {t.heardEnglish && <p className="chat-bubble-english"><PinyinText text={t.heardEnglish} /></p>}
        <Time iso={t.createdAt} />
      </div>
      {t.toneFeedback && <ToneFeedback feedback={t.toneFeedback} />}

      <div className="chat-bubble" data-mei="">
        <MeiName />
        <p><Pinyin text={t.replyPinyin} reportText={`${t.replyPinyin}\n${t.replyEnglish}`} /></p>
        <p className="chat-bubble-english"><PinyinText text={t.replyEnglish} /></p>
        {(t.hasZh || t.hasEn || t.voiceComing) && (
          <AudioClip
            waiting={t.voiceComing}
            src={t.hasZh ? clipUrl(t.id, "zh") : t.hasEn ? clipUrl(t.id, "en") : null}
            nextSrc={t.hasZh && t.hasEn ? clipUrl(t.id, "en") : null}
            label={T.replay}
          />
        )}
        {onDeleteTurn && (
          <button type="button" onClick={() => onDeleteTurn(t.id)} className="button danger self-start"><Bi label={T.deleteMessage} align="start" /></button>
        )}
      </div>
    </Fragment>
  ));
}
