"use client";

import { Fragment } from "react";
import { AudioClip } from "@/components/AudioClip";
import { Bi } from "@/components/Bi";
import { FollowLine, FollowWords } from "@/components/FollowWords";
import { MeiName } from "@/components/MeiThinking";
import { Pinyin } from "@/components/Pinyin";
import { PinyinText } from "@/components/PinyinText";
import { ToneFeedback } from "@/components/ToneFeedback";
import { NOT_WHAT_I_SAID } from "@/components/WrongWordsDialog";
import type { ToneFeedback as ToneFeedbackData } from "@/lib/tone-analysis";
import { T } from "@/lib/ui-text";
import { meiParts } from "@/lib/voice-parts";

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
  /** Goes up when the learner corrects their words, so the phone does not play the old answer. */
  version?: number;
};

const clipUrl = (turn: TurnDTO, kind: "zh" | "en") => `/api/files/${turn.id}/${kind}${turn.version ? `?v=${turn.version}` : ""}`;

// The words of the learner in a bubble. Also used while Mei is not sure and waits for "Yes".
export function LearnerWords({ pinyin, english }: { pinyin: string; english: string }) {
  return (
    <>
      {pinyin && <p><Pinyin text={pinyin} reportText={english ? `${pinyin}\n${english}` : pinyin} /></p>}
      {english && <p className="chat-bubble-english"><PinyinText text={english} /></p>}
    </>
  );
}

// The small action under the words of the learner.
export function WrongWordsButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return <button type="button" className="tone-line tone-line--plain" aria-haspopup="dialog" disabled={disabled} onClick={onClick}><Bi label={NOT_WHAT_I_SAID} align="end" reportable={false} /></button>;
}

function Time({ iso }: { iso: string }) {
  return (
    <time dateTime={iso} suppressHydrationWarning className="chat-bubble-english self-end">
      {new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
    </time>
  );
}

// Chat view: the learner's voice messages on the right, Mei's replies on the left.
// Every clip plays from saved audio. Only an English that was never made (the switch was off, or it failed) is made one time.
// Replay follows the same switch as the first play: the Chinese, then the English. The styles are under "Chat with Mei" in app/globals.css.
export function Thread({ turns, englishAfter, busy = false, onDeleteTurn, onWrongWords }: { turns: TurnDTO[]; /** Settings, Voice: "English after Chinese". */ englishAfter: boolean; busy?: boolean; onDeleteTurn?: (id: string) => void; /** "That is not what I said" under a message of the learner. */ onWrongWords?: (turn: TurnDTO) => void }) {
  const nextOf = (t: TurnDTO) => {
    const english = t.hasZh ? meiParts({ pinyin: t.replyPinyin, english: t.replyEnglish }, englishAfter, t.id, `turn:${t.id}`)[1] : undefined;
    return english ? { src: t.hasEn ? clipUrl(t, "en") : null, part: english } : null;
  };
  return turns.map((t) => (
    <Fragment key={t.id}>
      <div className="chat-bubble chat-bubble--mine">
        {t.hasLearner ? <AudioClip src={`/api/files/${t.id}/learner`} label={T.you} /> : <Bi label={T.you} align="start" />}
        <LearnerWords pinyin={t.heardPinyin} english={t.heardEnglish} />
        <Time iso={t.createdAt} />
      </div>
      {(t.toneFeedback || (onWrongWords && t.hasLearner)) && (
        <div className="turn-actions">
          {onWrongWords && t.hasLearner && <WrongWordsButton disabled={busy} onClick={() => onWrongWords(t)} />}
          {t.toneFeedback && <ToneFeedback feedback={t.toneFeedback} />}
        </div>
      )}

      <div className="chat-bubble" data-mei="">
        <MeiName />
        <p><FollowWords id={`turn:${t.id}`}><Pinyin text={t.replyPinyin} reportText={`${t.replyPinyin}\n${t.replyEnglish}`} words /></FollowWords></p>
        <p className="chat-bubble-english"><FollowLine id={`turn:${t.id}`}><PinyinText text={t.replyEnglish} /></FollowLine></p>
        {(t.hasZh || t.hasEn || t.voiceComing) && (
          <AudioClip
            waiting={t.voiceComing}
            src={t.hasZh ? clipUrl(t, "zh") : t.hasEn ? clipUrl(t, "en") : null}
            next={nextOf(t)}
            label={T.replay}
            follow={t.hasZh ? `turn:${t.id}` : undefined}
          />
        )}
        {onDeleteTurn && (
          <button type="button" onClick={() => onDeleteTurn(t.id)} className="button danger self-start"><Bi label={T.deleteMessage} align="start" reportable={false} /></button>
        )}
      </div>
    </Fragment>
  ));
}
