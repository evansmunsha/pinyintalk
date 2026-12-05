"use client";

import { useLayoutEffect, useState } from "react";
import { Bi } from "@/components/Bi";
import { PROFILE } from "@/lib/ui-text";

const STORAGE_KEY = "pinyin-talk-theme";

function systemTheme(): "light" | "dark" {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme: "light" | "dark") {
  document.documentElement.dataset.theme = theme;
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useLayoutEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      console.error("[theme] saved preference could not be read:", error);
    }
    const next = saved === "light" || saved === "dark" ? saved : systemTheme();
    applyTheme(next);
    setTheme(next);

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    function followSystemPreference(event: MediaQueryListEvent) {
      let preference: string | null = null;
      try {
        preference = localStorage.getItem(STORAGE_KEY);
      } catch (error) {
        console.error("[theme] saved preference could not be read:", error);
      }
      if (preference === "light" || preference === "dark") return;
      const system = event.matches ? "dark" : "light";
      applyTheme(system);
      setTheme(system);
    }
    media.addEventListener("change", followSystemPreference);
    return () => media.removeEventListener("change", followSystemPreference);
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    setTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch (error) {
      console.error("[theme] preference could not be saved:", error);
    }
  }

  return (
    <button
      type="button"
      role="switch"
      aria-label={`${PROFILE.darkMode.py} — ${PROFILE.darkMode.en}`}
      aria-checked={theme === "dark"}
      onClick={toggleTheme}
      className="flex min-h-11 items-center justify-center gap-2 px-3"
    >
      <Bi label={PROFILE.darkMode} reportable={false} />
      <span className="flex shrink-0 items-center gap-2" aria-hidden="true">
        <span className="min-w-8 text-right text-xs font-bold">{theme === "dark" ? "ON" : "OFF"}</span>
        <span className="pt-switch-track" data-state={theme === "dark" ? "on" : "off"}>
          <span className="pt-switch-thumb" />
        </span>
      </span>
    </button>
  );
}
