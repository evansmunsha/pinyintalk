"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Delete, Keyboard } from "lucide-react";
import { useEscapeLayer } from "@/lib/useEscapeLayer";

const LETTERS = {
  a: ["ā", "á", "ǎ", "à", "a"],
  e: ["ē", "é", "ě", "è", "e"],
  i: ["ī", "í", "ǐ", "ì", "i"],
  o: ["ō", "ó", "ǒ", "ò", "o"],
  u: ["ū", "ú", "ǔ", "ù", "u"],
  ü: ["ǖ", "ǘ", "ǚ", "ǜ", "ü"],
} as const;

type Vowel = keyof typeof LETTERS;
const TONE_NAMES = ["first", "second", "third", "fourth", "neutral"];
const TONE_COLORS = ["var(--blue)", "var(--green)", "var(--purple)", "var(--red)", "var(--text)"];
const TONE_CURVES = ["M2 8 L14 8", "M2 12 Q8 12 14 3", "M2 4 Q4 12 8 12 Q12 12 14 4", "M2 3 L14 12", "M2 8 L14 8"];
const PANEL_WIDTH = 340;
const PANEL_HEIGHT = 150;

// The small keyboard icon beside an input, and the panel of tone letters it opens.
// The panel floats above the page (a bottom sheet on phones), so nothing on the page moves.
export function ToneKeyboard({ onInsert, onBackspace, disabled = false }: {
  onInsert: (letter: string) => void;
  onBackspace: () => void;
  disabled?: boolean;
}) {
  const [position, setPosition] = useState<CSSProperties | null>(null);
  const [vowel, setVowel] = useState<Vowel | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const open = position !== null;

  function close() {
    setPosition(null);
    setVowel(null);
  }
  useEscapeLayer(open, close);

  // On a computer the panel is placed next to the icon, so close it if the window changes size.
  useEffect(() => {
    if (!open) return;
    window.addEventListener("resize", close);
    return () => window.removeEventListener("resize", close);
  }, [open]);

  // On a phone the panel is at the bottom of the screen. A popup then makes room for it (--tone-room in app/globals.css).
  useEffect(() => {
    if (!open || !panelRef.current) return;
    const page = document.documentElement;
    const panel = panelRef.current;
    const measure = () => page.style.setProperty("--tone-room", `${panel.offsetHeight}px`);
    const watcher = new ResizeObserver(measure);
    watcher.observe(panel);
    measure();
    return () => {
      watcher.disconnect();
      page.style.removeProperty("--tone-room");
    };
  }, [open]);

  function toggle() {
    if (open || !buttonRef.current) return close();
    const box = buttonRef.current.getBoundingClientRect();
    // Under or above the whole text box, so the words stay visible.
    const row = buttonRef.current.closest(".tone-input-row")?.getBoundingClientRect() ?? box;
    const below = row.bottom + 8;
    setPosition({
      "--tone-left": `${Math.max(8, box.right - PANEL_WIDTH)}px`,
      "--tone-top": `${below + PANEL_HEIGHT > window.innerHeight ? Math.max(8, row.top - PANEL_HEIGHT - 8) : below}px`,
    } as CSSProperties);
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="app-icon-button app-icon-button--boxed"
        aria-label="Tone keyboard"
        title="Tone keyboard"
        aria-expanded={open}
        disabled={disabled}
        onClick={toggle}
      >
        <Keyboard size={18} aria-hidden="true" />
      </button>
      {open && createPortal(
        // The clear layer catches a tap outside the panel without pressing anything behind it.
        <div className="tone-panel-layer" role="presentation" onClick={(event) => {
          event.stopPropagation();
          if (event.target === event.currentTarget) close();
        }}>
          <section ref={panelRef} role="dialog" aria-label="Tone keyboard" className="tone-panel" style={position}>
            <div className="tone-panel-row">
              {(Object.keys(LETTERS) as Vowel[]).map((item) => (
                <button type="button" key={item} aria-pressed={vowel === item} aria-label={`Choose a tone for ${item}`}
                  onClick={() => setVowel(vowel === item ? null : item)} className={`button ${vowel === item ? "primary" : ""}`}>
                  {item}
                </button>
              ))}
              <button type="button" className="button" onClick={onBackspace} aria-label="Backspace"><Delete size={18} aria-hidden="true" /></button>
            </div>
            {vowel && (
              <div className="tone-panel-row" role="group" aria-label={`${vowel} tone choices`}>
                {LETTERS[vowel].map((letter, index) => (
                  <button type="button" key={letter} aria-label={`${letter}, ${TONE_NAMES[index]} tone`} className="button tone-panel-letter"
                    onClick={() => { onInsert(letter); close(); }}>
                    <span style={{ color: TONE_COLORS[index] }}>{letter}</span>
                    <svg aria-hidden="true" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke={TONE_COLORS[index]} strokeLinecap="round" strokeWidth="2"><path d={TONE_CURVES[index]} /></svg>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>,
        document.body,
      )}
    </>
  );
}
