import type { ReactNode } from "react";
import { Bi } from "@/components/Bi";
import { syllableCount } from "@/lib/pinyin-tones";
import type { SayWord } from "@/lib/say-it";

// The words of one sentence, used in Say it and in History. A Chinese word is a small card: pinyin in its tone colours, and the
// English meaning directly under it. English words between them are normal running text.
export function SayWords({ words, live = false, wait = false, onUnknown }: {
  words: SayWord[];
  /** A blinking line at the end while the phone listens. */
  live?: boolean;
  /** The meanings can still come, so a word without one shows "…" and not "?". */
  wait?: boolean;
  /** A tap on a word that has no meaning. */
  onUnknown?: () => void;
}) {
  const parts: ReactNode[] = [];
  let english: string[] = [];
  const flush = () => {
    if (english.length) parts.push(<span key={parts.length} className="say-run">{english.map((word, index) => <span key={index}><span data-word={1}>{word}</span> </span>)}</span>);
    english = [];
  };
  for (const word of words) {
    if (!word.zh && !word.en && !/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ…]/i.test(word.py)) {
      english.push(word.py);
      continue;
    }
    flush();
    const card = <Bi label={{ py: word.py, en: word.en || (wait ? "…" : "?") }} reportable={false} />;
    parts.push(!word.en && !wait && onUnknown
      ? <button key={parts.length} type="button" className="say-word say-word--unknown" data-word={syllableCount(word.py)} aria-label={`${word.py}: meaning not found`} onClick={onUnknown}>{card}</button>
      : <span key={parts.length} className="say-word" data-word={syllableCount(word.py)}>{card}</span>);
  }
  flush();
  return (
    <div className="say-words">
      {parts}
      {live && <span className="say-cursor" aria-hidden="true" />}
    </div>
  );
}
