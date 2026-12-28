"use client";

import { useLayoutEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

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
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={theme === "dark"}
      onClick={toggleTheme}
      className="flex h-11 w-11 items-center justify-center border border-[var(--line)] bg-[var(--card)]"
      style={{ borderRadius: "8px" }}
    >
      {theme === "dark"
        ? <Sun size={16} aria-hidden="true" />
        : <Moon size={16} aria-hidden="true" />
      }
    </button>
  );
}
