"use client";

import { useEffect, useRef, type RefObject } from "react";

// Runs once when a part of the page comes into view. Used to load a small sound before the tap.
export function useOnScreen(part: RefObject<Element | null>, onSeen: () => void, watch: string | null) {
  const seen = useRef(onSeen);
  useEffect(() => { seen.current = onSeen; });
  useEffect(() => {
    if (!part.current || !watch || !("IntersectionObserver" in window)) return;
    let wait: ReturnType<typeof setTimeout> | undefined;
    const watcher = new IntersectionObserver(([entry]) => {
      clearTimeout(wait);
      // Somebody who scrolls past quickly does not load anything.
      if (entry.isIntersecting) wait = setTimeout(() => { watcher.disconnect(); seen.current(); }, 250);
    });
    watcher.observe(part.current);
    return () => { clearTimeout(wait); watcher.disconnect(); };
  }, [part, watch]);
}
