"use client";

import { useLayoutEffect, useRef, useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { ToneKeyboard } from "@/components/ToneKeyboard";
import { insertToneAtCursor } from "@/lib/pinyin";

type SharedProps = {
  value: string;
  onChange: (value: string) => void;
  wrapperClassName?: string;
  belowInput?: ReactNode;
};

type InputProps = SharedProps & {
  as?: "input";
  inputProps?: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type">;
};

type TextareaProps = SharedProps & {
  as: "textarea";
  /** The box grows with the words, and a small button makes it bigger. For long sentences. */
  grow?: boolean;
  inputProps?: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange">;
};

// A text box with the small tone keyboard icon beside it. Use it wherever a learner may type pinyin.
export function ToneTextInput(props: InputProps | TextareaProps) {
  const { value, onChange, wrapperClassName = "", belowInput } = props;
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const grow = props.as === "textarea" && Boolean(props.grow);
  const [big, setBig] = useState(false);

  // As tall as the words. The smallest and the biggest height are in app/globals.css (.tone-grow).
  useLayoutEffect(() => {
    const box = inputRef.current;
    if (!grow || !box) return;
    box.style.height = "auto";
    if (!big) box.style.height = `${box.scrollHeight + 2}px`;
  }, [grow, big, value]);

  // Puts the typing cursor back where it belongs after the text changes.
  function restoreCursor(cursor: number) {
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(cursor, cursor);
    });
  }

  function insertAtCursor(letter: string) {
    const start = inputRef.current?.selectionStart ?? value.length;
    const end = inputRef.current?.selectionEnd ?? start;
    const insertion = insertToneAtCursor(value, start, end, letter);
    onChange(insertion.text);
    restoreCursor(insertion.cursor);
  }

  function backspaceAtCursor() {
    const start = inputRef.current?.selectionStart ?? value.length;
    const end = inputRef.current?.selectionEnd ?? start;
    if (start === 0 && end === 0) return;
    const from = start === end ? start - 1 : start;
    onChange(`${value.slice(0, from)}${value.slice(end)}`);
    restoreCursor(from);
  }

  return (
    <div className={wrapperClassName}>
      <div className={`tone-input-row${grow ? " tone-grow" : ""}`} data-big={grow && big ? "" : undefined}>
        {props.as === "textarea" ? (
          <textarea
            {...props.inputProps}
            ref={(element) => { inputRef.current = element; }}
            value={value}
            onChange={(event) => onChange(event.target.value)}
          />
        ) : (
          <input
            {...props.inputProps}
            ref={(element) => { inputRef.current = element; }}
            type="text"
            value={value}
            onChange={(event) => onChange(event.target.value)}
          />
        )}
        {grow && (
          <button type="button" className="app-icon-button tone-grow-button" aria-pressed={big} aria-label={big ? "Make the box smaller" : "Make the box bigger"} title={big ? "Make smaller" : "Make bigger"} onClick={() => setBig(!big)}>
            {big ? <Minimize2 size={18} aria-hidden="true" /> : <Maximize2 size={18} aria-hidden="true" />}
          </button>
        )}
        <ToneKeyboard onInsert={insertAtCursor} onBackspace={backspaceAtCursor} disabled={props.inputProps?.disabled} />
      </div>
      {belowInput}
    </div>
  );
}
