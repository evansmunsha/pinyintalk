'use client'

import { useState } from 'react'
import { Keyboard, Delete } from 'lucide-react'
import { Pair } from './pair'
import { V0Pair } from './V0Pair'

const letters = {
  a: ['ā', 'á', 'ǎ', 'à', 'a'],
  e: ['ē', 'é', 'ě', 'è', 'e'],
  i: ['ī', 'í', 'ǐ', 'ì', 'i'],
  o: ['ō', 'ó', 'ǒ', 'ò', 'o'],
  u: ['ū', 'ú', 'ǔ', 'ù', 'u'],
  ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ', 'ü'],
} as const

type Vowel = keyof typeof letters
type Tone = 1 | 2 | 3 | 4 | 5
const toneNames = ['first', 'second', 'third', 'fourth', 'neutral']
const toneColors = ['var(--blue)', 'var(--green)', 'var(--purple)', 'var(--red)', 'var(--text)']
const toneCurves = ['M2 8 L14 8', 'M2 12 Q8 12 14 3', 'M2 4 Q4 12 8 12 Q12 12 14 4', 'M2 3 L14 12', 'M2 8 L14 8']

export function ToneKeyboard({ open, panelId, onOpenChange, onInsert, onBackspace, v0Appearance = false }: {
  open: boolean
  panelId: string
  onOpenChange: (open: boolean) => void
  onInsert: (letter: string) => void
  onBackspace: () => void
  v0Appearance?: boolean
}) {
  const [activeVowel, setActiveVowel] = useState<Vowel | null>(null)

  return <div className={`flex flex-col gap-2 ${v0Appearance ? 'v0-tone-keyboard' : ''}`}>
    <button type="button" className={`button ${v0Appearance ? 'v0-tone-keyboard-toggle' : ''}`} aria-expanded={open} aria-controls={panelId} onClick={() => { onOpenChange(!open); setActiveVowel(null) }}>
      <Keyboard size={18} aria-hidden="true"/>
      {v0Appearance
        ? <V0Pair py="Shēng diào jiàn pán" en="Tone keyboard"/>
        : <Pair py="Shēng diào jiàn pán" en="Tone keyboard"/>}
    </button>
    <section id={panelId} hidden={!open} aria-label="Tone keyboard" className="rounded-lg border border-[var(--line)] bg-[var(--bg)] p-3 text-[var(--text)]">
      <div className="flex flex-wrap vowel-keys">
        {(Object.keys(letters) as Vowel[]).map(vowel => <button type="button" key={vowel} aria-pressed={activeVowel === vowel} aria-controls={`${panelId}-tones`} aria-label={`Choose a tone for ${vowel}`} onClick={() => setActiveVowel(activeVowel === vowel ? null : vowel)} className={`button min-w-11 text-lg font-semibold ${activeVowel === vowel ? 'primary' : ''}`}>{vowel}</button>)}
        <button type="button" className="button min-w-11" onClick={onBackspace} aria-label="Backspace"><Delete size={20} aria-hidden="true"/></button>
      </div>
      <div id={`${panelId}-tones`} role="group" aria-label={activeVowel ? `${activeVowel} tone choices` : 'Tone choices'} hidden={!activeVowel}>
        {activeVowel && <div className="mt-2 flex flex-wrap tone-keys">{letters[activeVowel].map((letter, index) => {
          const tone = (index + 1) as Tone
          return <button type="button" key={letter} aria-label={`${letter}, ${toneNames[index]} tone`} onClick={() => { onInsert(letter); setActiveVowel(null) }} className="button min-w-11 flex-col gap-0 text-lg font-semibold">
            <span style={{ color: toneColors[tone - 1] }}>{letter}</span>
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3" fill="none" stroke={toneColors[tone - 1]} strokeLinecap="round" strokeWidth="2"><path d={toneCurves[tone - 1]}/></svg>
          </button>
        })}</div>}
      </div>
    </section>
  </div>
}
