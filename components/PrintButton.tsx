"use client";

import { useEffect } from "react";
import { Printer } from "lucide-react";
import { Bi } from "@/components/Bi";

// Opens the print window of the phone or computer. There a person can also choose "Save as PDF".
export function PrintButton() {
  // In dark mode the words are light, and nobody could read them on white paper. So printing always uses the light colours.
  useEffect(() => {
    const root = document.documentElement;
    let before: string | undefined;
    const toLight = () => {
      before = root.dataset.theme;
      root.dataset.theme = "light";
    };
    const goBack = () => {
      if (before) root.dataset.theme = before;
    };
    window.addEventListener("beforeprint", toLight);
    window.addEventListener("afterprint", goBack);
    return () => {
      window.removeEventListener("beforeprint", toLight);
      window.removeEventListener("afterprint", goBack);
    };
  }, []);

  return (
    <button type="button" className="button primary" onClick={() => window.print()}>
      <Printer size={16} aria-hidden="true" />
      <Bi label={{ py: "Dǎyìn huò cún chéng PDF", en: "Print or save as PDF" }} reportable={false} />
    </button>
  );
}
