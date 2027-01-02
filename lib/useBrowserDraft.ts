"use client";

import { useEffect, useRef, useState } from "react";

// Keeps what a person typed in a form in this browser, so nothing is lost when the page closes.
// The server is never used. Without browser storage (for example in a private window) the form simply works as before.
const PREFIX = "pt-draft:";
const TOO_OLD = 60 * 86_400_000;

type Stored = { base: string; json: string; at: number };

function read(key: string): Stored | null {
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? "null") as Stored | null;
    return stored && Date.now() - stored.at < TOO_OLD ? stored : null;
  } catch {
    return null;
  }
}

function write(key: string, stored: Stored | null) {
  try {
    if (stored) localStorage.setItem(key, JSON.stringify(stored));
    else localStorage.removeItem(key);
  } catch {
    // The storage is full or switched off. The form still works.
  }
}

// name: a short name of the form. value: what is in the form now. restore: puts an old draft back into the form.
// When the form goes back to how it started (for example after sending), the draft is removed.
export function useBrowserDraft<T>(name: string, value: T, restore: (old: T) => void) {
  const key = PREFIX + name;
  const json = JSON.stringify(value);
  const [restored, setRestored] = useState(false);
  // How the form started. A draft that was made for other start values (for example an older profile) is not used.
  const [base, setBase] = useState(json);
  const start = useRef(json);
  const ready = useRef(false);
  const restoreNow = useRef(restore);

  useEffect(() => {
    // A moment later, so the page on the server and in the browser start the same.
    const timer = setTimeout(() => {
      const old = read(key);
      ready.current = true;
      if (!old || old.base !== start.current || old.json === start.current) return;
      restoreNow.current(JSON.parse(old.json) as T);
      setRestored(true);
    }, 0);
    return () => clearTimeout(timer);
  }, [key]);

  useEffect(() => {
    if (ready.current) write(key, json === base ? null : { base, json, at: Date.now() });
  }, [key, json, base]);

  return {
    /** True when an old draft was put back and is not sent yet. */
    restored: restored && json !== base,
    /** Call it after the form was saved and keeps its words. */
    saved() {
      setBase(json);
      setRestored(false);
    },
  };
}

// Forgets one draft, for example when the form closes right after it was sent.
export function removeBrowserDraft(name: string): void {
  write(PREFIX + name, null);
}

// Removes every draft on this phone. Used when a person signs out, because the next person may use the same phone.
export function clearBrowserDrafts(): void {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key);
  } catch {
    // No storage, so there are no drafts.
  }
}
