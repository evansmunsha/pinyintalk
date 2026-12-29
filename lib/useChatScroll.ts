"use client";

import { useEffect, useRef, type RefObject } from "react";

// Keeps the newest message of a chat in view. Only the list scrolls, never the whole page.
// "answers" is the number of answers of Mei. When a new one comes, the list shows its start, so a long answer is read from the top.
// "change" is anything else that should bring the end of the list into view, for example an error.
export function useChatScroll(list: RefObject<HTMLElement | null>, answers: number, change: string) {
  const known = useRef(answers);
  useEffect(() => {
    const box = list.current;
    if (!box) return;
    let top = box.scrollHeight - box.clientHeight;
    if (answers > known.current) {
      const newest = [...box.querySelectorAll<HTMLElement>("[data-mei]")].at(-1);
      // 28 pixels lower, so the soft edge on top does not cover the first line.
      if (newest) top = Math.min(top, box.scrollTop + newest.getBoundingClientRect().top - box.getBoundingClientRect().top - 28);
    }
    known.current = answers;
    box.scrollTo({ top, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [list, answers, change]);
}
