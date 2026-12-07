"use client";

import { useId, useRef, useSyncExternalStore, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { ToneKeyboard } from "@/components/ToneKeyboard";
import { insertToneAtCursor } from "@/lib/pinyin";

const STORAGE_KEY = "pinyin-talk-tone-keyboard-visible";
const CHANGE_EVENT = "pinyin-talk-tone-keyboard-preference-change";
let memoryPreference: string | null = null;

function getSavedPreference() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? memoryPreference;
  } catch (error) {
    console.error("[tone-keyboard] saved preference could not be read:", error);
    return memoryPreference;
  }
}

function subscribeToPreference(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function getServerPreference() {
  return null;
}

type SharedProps = {
  value: string;
  onChange: (value: string) => void;
  defaultOpen?: boolean;
  wrapperClassName?: string;
  belowInput?: ReactNode;
  toneKeyboardAppearance?: "default" | "v0";
};

type InputProps = SharedProps & {
  as?: "input";
  inputProps?: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type">;
};

type TextareaProps = SharedProps & {
  as: "textarea";
  inputProps?: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange">;
};

export function ToneTextInput(props: InputProps | TextareaProps) {
  const {
    value,
    onChange,
    defaultOpen = true,
    wrapperClassName = "",
    belowInput,
    toneKeyboardAppearance = "default",
  } = props;
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const panelId = useId();
  const savedPreference = useSyncExternalStore(subscribeToPreference, getSavedPreference, getServerPreference);
  const keyboardOpen = savedPreference === "true" || (savedPreference !== "false" && defaultOpen);

  function setKeyboardPreference(open: boolean) {
    memoryPreference = String(open);
    try {
      localStorage.setItem(STORAGE_KEY, memoryPreference);
    } catch (error) {
      console.error("[tone-keyboard] preference could not be saved:", error);
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  function insertAtCursor(letter: string) {
    const element = inputRef.current;
    const start = element?.selectionStart ?? value.length;
    const end = element?.selectionEnd ?? start;
    const insertion = insertToneAtCursor(value, start, end, letter);
    onChange(insertion.text);
    requestAnimationFrame(() => {
      const current = inputRef.current;
      current?.focus();
      current?.setSelectionRange(insertion.cursor, insertion.cursor);
    });
  }

  function backspaceAtCursor() {
    const element = inputRef.current;
    if (!element) return;
    const start = element.selectionStart ?? value.length;
    const end = element.selectionEnd ?? start;
    if (start === 0 && end === 0) return;
    const from = start === end ? start - 1 : start;
    onChange(`${value.slice(0, from)}${value.slice(end)}`);
    requestAnimationFrame(() => {
      const current = inputRef.current;
      current?.focus();
      current?.setSelectionRange(from, from);
    });
  }

  return (
    <div className={`space-y-2 ${wrapperClassName}`}>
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
      {belowInput}
      <ToneKeyboard
        open={keyboardOpen}
        panelId={panelId}
        onOpenChange={setKeyboardPreference}
        onInsert={insertAtCursor}
        onBackspace={backspaceAtCursor}
        v0Appearance={toneKeyboardAppearance === "v0"}
      />
    </div>
  );
}
