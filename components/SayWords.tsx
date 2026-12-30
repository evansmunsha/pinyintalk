import { Bi } from "@/components/Bi";
import type { SayWord } from "@/lib/say-it";

// Words one after the other: pinyin in its tone colours, and the English meaning directly under it. Used in Say it and in History.
export function SayWords({ words, live = false }: { words: SayWord[]; /** A blinking line at the end while the phone listens. */ live?: boolean }) {
  return (
    <div className="say-words">
      {words.map((word, index) => <Bi key={index} label={{ py: word.py, en: word.en }} reportable={false} />)}
      {live && <span className="say-cursor" aria-hidden="true" />}
    </div>
  );
}
