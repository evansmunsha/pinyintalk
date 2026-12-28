"use client";

import { useEffect, useRef } from "react";

// Popups can sit on top of each other (a tone keyboard over a report form).
// This list remembers the order, so the Escape key closes only the top one.
const layers: symbol[] = [];

// Closes the popup that uses it when Escape is pressed and it is the top popup.
export function useEscapeLayer(active: boolean, onClose: () => void) {
  const latestClose = useRef(onClose);
  useEffect(() => {
    latestClose.current = onClose;
  });

  useEffect(() => {
    if (!active) return;
    const id = Symbol("layer");
    layers.push(id);
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && layers.at(-1) === id) latestClose.current();
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      layers.splice(layers.indexOf(id), 1);
    };
  }, [active]);
}
