"use client";

import { createContext, Fragment, useContext, useState, type ReactNode } from "react";

const MadeHere = createContext<(id: string | null) => void>(() => undefined);

/** The chat calls this with the id of a talk that began on this page, and with null when it is emptied for a new one. */
export const useMadeHere = () => useContext(MadeHere);

// Starts the chat again when another talk opens, and keeps it in every other case.
// A new talk gets its id after the first answer. When the page refreshes after that, the server sends this id for the first time.
// It is still the same talk, so the typed words, the tone result and the "New phrase" card must stay.
export function KeepChat({ id, children }: { /** The talk the server found for this address. */ id: string | null; children: ReactNode }) {
  const [madeHere, setMadeHere] = useState<string | null>(null);
  const [shown, setShown] = useState({ id, round: 0 });
  if (id !== shown.id) setShown({ id, round: id !== null && id === madeHere ? shown.round : shown.round + 1 });
  return <MadeHere value={setMadeHere}><Fragment key={shown.round}>{children}</Fragment></MadeHere>;
}
