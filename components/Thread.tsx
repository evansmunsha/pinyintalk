"use client";

import { AudioClip } from "@/components/AudioClip";
import { Bi } from "@/components/Bi";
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
};

const clipUrl = (id: string, kind: "learner" | "zh" | "en") => `/api/files/${id}/${kind}`;

function Time({ iso }: { iso: string }) {
  return (
    <time dateTime={iso} suppressHydrationWarning className="text-xs text-stone-400">
      {new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
    </time>
  );
}

// Chat view: the learner's voice messages on the right, Mei's replies on the left.
// Every clip plays from saved audio, so replaying never costs anything.
export function Thread({ turns, onDeleteTurn }: { turns: TurnDTO[]; onDeleteTurn?: (id: string) => void }) {
  return (
    <div className="space-y-5">
      {turns.map((t) => (
        <div key={t.id} className="space-y-3">
          <div className="ml-auto w-[90%] max-w-sm space-y-2 border border-teal-200 bg-teal-50 p-3" style={{ borderRadius: "8px" }}>
            {t.hasLearner ? (
              <AudioClip src={clipUrl(t.id, "learner")} label={T.you} />
            ) : (
              <p className="text-sm text-teal-700"><Bi label={T.you} align="start" /></p>
            )}
            {t.heardPinyin && <p className="break-words text-xl font-semibold"><Pinyin text={t.heardPinyin} reportText={t.heardEnglish ? `${t.heardPinyin}\n${t.heardEnglish}` : t.heardPinyin} /></p>}
            {t.heardEnglish && <p className="break-words text-sm text-stone-600"><PinyinText text={t.heardEnglish} /></p>}
            {t.toneFeedback && <ToneFeedback feedback={t.toneFeedback} />}
            <div className="text-right"><Time iso={t.createdAt} /></div>
          </div>

          <div className="w-[90%] max-w-sm space-y-2 bg-white p-3 shadow-sm" style={{ borderRadius: "8px" }}>
            <p className="text-sm text-teal-700"><Bi label={T.mei} align="start" /></p>
            <p className="break-words text-2xl font-semibold">
              <Pinyin text={t.replyPinyin} reportText={`${t.replyPinyin}\n${t.replyEnglish}`} />
            </p>
            <p className="break-words text-sm text-stone-600"><PinyinText text={t.replyEnglish} /></p>
            {(t.hasZh || t.hasEn) && (
              <AudioClip
                src={t.hasZh ? clipUrl(t.id, "zh") : t.hasEn ? clipUrl(t.id, "en") : null}
                nextSrc={t.hasZh && t.hasEn ? clipUrl(t.id, "en") : null}
                label={T.replay}
              />
            )}
            {onDeleteTurn && (
              <button onClick={() => onDeleteTurn(t.id)} className="min-h-11 text-sm text-red-700 underline">
                <Bi label={T.deleteMessage} align="start" />
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
