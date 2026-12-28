"use client";

import { createContext, useContext, type ReactNode } from "react";
import { labelKey, type LabelOverrides } from "@/lib/label-key";

const Overrides = createContext<LabelOverrides>({});

// Gives every label on the page the admin's corrections.
export function LabelProvider({ overrides, children }: { overrides: LabelOverrides; children: ReactNode }) {
  return <Overrides.Provider value={overrides}>{children}</Overrides.Provider>;
}

// The words to show for one label: the correction if there is one, otherwise the words in the code.
export function useLabel(py: string, en: string) {
  const key = labelKey(py, en);
  const override = useContext(Overrides)[key];
  return { key, py: override?.py ?? py, en: override?.en ?? en };
}
