"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { rememberStep } from "@/lib/came-from";

// Tells the Back button which pages were opened before this one. It shows nothing. See lib/came-from.ts.
export function StepMemory() {
  const path = usePathname();
  useEffect(() => { rememberStep(path); }, [path]);
  return null;
}
