"use client";

import { useState } from "react";
import { Keyboard, Delete } from "lucide-react";
import { Pinyin } from "@/components/Pinyin";
import { V0Pair } from "@/components/V0Pair";

const LETTERS = {
a: ["ā", "á", "ǎ", "à", "a"],
e: ["ē", "é", "ě", "è", "e"],
i: ["ī", "í", "ǐ", "ì", "i"],
o: ["ō", "ó", "ǒ", "ò", "o"],
u: ["ū", "ú", "ǔ", "ù", "u"],
ü: ["ǖ", "ǘ", "ǚ", "ǜ", "ü"],
} as const;

type Vowel = keyof typeof LETTERS;

const VOWELS = Object.keys(LETTERS) as Vowel[];
const TONE_NAMES = ["first", "second", "third", "fourth", "neutral"];
const TONE_COLORS = ["var(--blue)", "var(--green)", "var(--purple)", "var(--red)", "var(--text)"];
const TONE_CURVES = [
"M2 8 L14 8",
"M2 12 Q8 12 14 3",
"M2 4 Q4 12 8 12 Q12 12 14 4",
"M2 3 L14 12",
"M2 8 L14 8",
];

export function ToneKeyboard({
open,
panelId,
onOpenChange,
onInsert,
onBackspace,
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
<div className="flex flex-col gap-2">
<button
type="button"
className="button"
aria-expanded={open}
aria-controls={panelId}
aria-label={open ? "Hide tone keyboard" : "Show tone keyboard"}
onClick={toggle}
>
<Keyboard size={18} aria-hidden="true" />
<V0Pair py="Shēng diào jiàn pán" en="Tone keyboard" />
</button>

<section
id={panelId}
hidden={!open}
aria-label="Tone keyboard"
className="rounded-lg border border-(--line) bg-(--bg) p-3 text-(--text)"
>
<div className="flex flex-wrap gap-2">
{VOWELS.map((vowel) => (
<button
type="button"
key={vowel}
aria-pressed={activeVowel === vowel}
aria-controls={`${panelId}-tones`}
aria-label={`Choose a tone for ${vowel}`}
onClick={() => setActiveVowel(activeVowel === vowel ? null : vowel)}
className={`button min-w-11 text-lg font-semibold ${activeVowel === vowel ? "primary" : ""}`}
>
<Pinyin text={vowel} reportable={false} />
</button>
))}
<button
type="button"
className="button min-w-11"
onClick={onBackspace}
aria-label="Backspace"
>
<Delete size={20} aria-hidden="true" />
</button>
</div>

<div
id={`${panelId}-tones`}
role="group"
aria-label={activeVowel ? `${activeVowel} tone choices` : "Tone choices"}
hidden={!activeVowel}
>
{activeVowel && (
<div className="mt-2 flex flex-wrap gap-2">
{LETTERS[activeVowel].map((letter, index) => (
<button
type="button"
key={letter}
aria-label={`${letter}, ${TONE_NAMES[index]} tone`}
onClick={() => {
onInsert(letter);
setActiveVowel(null);
}}
style={{ color: TONE_COLORS[index] }}
className="button min-w-11 flex-col gap-0 text-lg font-semibold"
>
<span>{letter}</span>
<svg
aria-hidden="true"
viewBox="0 0 16 16"
className="size-3"
fill="none"
stroke="currentColor"
strokeLinecap="round"
strokeWidth="2"
>
<path d={TONE_CURVES[index]} />
</svg>
</button>
))}
</div>
)}
</div>
</section>
</div>
);
}
