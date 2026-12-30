"use client";

import { useEffect } from "react";
import { openGate } from "@/lib/gate";

// Takes the place of a red error line when the server said "confirm your email first" or "are you 18?".
// It draws nothing itself. It opens the shared popup of components/CommunityGate.tsx.
export function GateNotice({ message }: { message: string }) {
  useEffect(() => { openGate(message); }, [message]);
  return null;
}
