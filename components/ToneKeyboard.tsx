"use client";

import { useState } from "react";
import { Bi } from "@/components/Bi";
import { Pinyin } from "@/components/Pinyin";
import { V0Pair } from "@/components/V0Pair";

const VOWELS = ["a", "e", "i", "o", "u", "ü"] as const;
type Vowel = (typeof VOWELS)[number];
type Tone = 1 | 2 | 3 | 4 | 5;

const LETTERS: Record<Vowel, readonly [string, string, string, string, string]> = {
  a: ["ā", "á", "ǎ", "à", "a"],
  e: ["ē", "é", "ě", "è", "e"],
  i: ["ī", "í", "ǐ", "ì", "i"],
  o: ["ō", "ó", "ǒ", "ò", "o"],
  u: ["ū", "ú", "ǔ", "ù", "u"],
  ü: ["ǖ", "ǘ", "ǚ", "ǜ", "ü"],
};

const TONE_VARIABLE: Record<Tone, string> = {
  1: "--tone-first",
  2: "--tone-second",
  3: "--tone-third",
  4: "--tone-fourth",
  5: "--tone-neutral",
};

function ToneCurve({ tone }: { tone: Tone }) {
  const paths: Record<Tone, string> = {
    1: "M2 8 L14 8",
    2: "M2 12 Q8 12 14 3",
    3: "M2 4 Q4 12 8 12 Q12 12 14 4",
    4: "M2 3 L14 12",
    5: "M2 8 L14 8",
  };
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2">
      <path d={paths[tone]} />
    </svg>
  );
}

export function ToneKeyboard({
  open,
  panelId,
  onOpenChange,
  onInsert,
  onBackspace,
  v0Appearance = false,
}: {
  open: boolean;
  panelId: string;
  onOpenChange: (open: boolean) => void;
  onInsert: (letter: string) => void;
  onBackspace: () => void;
  v0Appearance?: boolean;
}) {
  const [activeVowel, setActiveVowel] = useState<Vowel | null>(null);

  function toggle() {
    onOpenChange(!open);
    setActiveVowel(null);
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Hide tone keyboard" : "Show tone keyboard"}
        onClick={toggle}
        className="flex min-h-11 items-center gap-2 rounded-xl border border-stone-300 bg-white px-3 text-left"
      >
        <span aria-hidden="true" className="text-xl">⌨</span>
        {v0Appearance ? (
          <V0Pair py="Shēng diào jiàn pán" en="Tone keyboard" />
        ) : (
          <Bi label={{ py: "shēngdiào jiànpán", en: "Tone keyboard" }} align="start" className="text-sm" />
        )}
      </button>

      <section
        id={panelId}
        hidden={!open}
        aria-label="Tone keyboard"
        className="space-y-3 rounded-xl border border-stone-200 bg-white p-3"
      >
        <div className="flex flex-wrap gap-3">
          {VOWELS.map((vowel) => (
            <button
              type="button"
              key={vowel}
              aria-pressed={activeVowel === vowel}
              aria-controls={`${panelId}-tones`}
              aria-label={`Choose a tone for ${vowel}`}
              onClick={() => setActiveVowel(activeVowel === vowel ? null : vowel)}
              className={`m-0.5 min-h-11 min-w-11 rounded-lg border px-3 text-lg font-semibold ${
                activeVowel === vowel ? "border-teal-700 bg-teal-50" : "border-stone-300 bg-stone-50"
              }`}
            >
              <Pinyin text={vowel} reportable={false} />
            </button>
          ))}
          <button
            type="button"
            onClick={onBackspace}
            aria-label="Backspace"
            className="m-0.5 min-h-11 min-w-11 rounded-lg border border-stone-300 bg-stone-50 px-3 text-lg"
          >
            ⌫
          </button>
        </div>

        <div
          id={`${panelId}-tones`}
          role="group"
          aria-label={activeVowel ? `${activeVowel} tone choices` : "Tone choices"}
          hidden={!activeVowel}
          className="flex flex-wrap gap-3"
        >
          {activeVowel
            ? LETTERS[activeVowel].map((letter, index) => {
                const tone = (index + 1) as Tone;
                return (
                  <button
                    type="button"
                    aria-label={`${letter}, tone ${tone === 5 ? "neutral" : tone}`}
                    key={letter}
                    onClick={() => {
                      onInsert(letter);
                      setActiveVowel(null);
                    }}
                    style={{ color: `var(${TONE_VARIABLE[tone]})` }}
                    className="m-0.5 flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-lg border border-stone-200 bg-white px-2 text-lg font-semibold"
                  >
                    <span>{letter}</span>
                    <ToneCurve tone={tone} />
                  </button>
                );
              })
            : null}
        </div>
      </section>
    </div>
  );
}