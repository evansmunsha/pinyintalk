"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown, LoaderCircle } from "lucide-react";
import { listLikersAction, type Liker } from "@/app/actions/likes";
import { Bi, ErrorBox } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { UserProfileLink } from "@/components/UserProfileLink";
import type { LikeKind } from "@/lib/notification-kinds";
import { orNetworkError } from "@/lib/safe-action";

// Everybody who liked one thing, with picture and name, 20 at a time. Only the owner can open it; the server checks that.
export function LikersDialog({ kind, id, onClose }: { kind: LikeKind; id: string; onClose: () => void }) {
  const [people, setPeople] = useState<Liker[]>([]);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (skip: number) => {
    setBusy(true);
    setError("");
    const result = await orNetworkError(listLikersAction(kind, id, skip));
    setBusy(false);
    if (!result.ok) return setError(result.error);
    // Somebody may like it between two taps, so nobody is put in the list twice.
    setPeople((known) => (skip ? [...known, ...result.people.filter((person) => !known.some((old) => old.id === person.id))] : result.people));
    setMore(result.more);
  }, [kind, id]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(0), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  return (
    <Dialog centered title={{ py: "Shéi xǐhuan", en: "Who liked it" }} onClose={onClose}>
      <ErrorBox message={error} />
      {!busy && !error && people.length === 0 && <Bi label={{ py: "Hái méiyǒu rén xǐhuan", en: "No likes now." }} reportable={false} />}
      {people.length > 0 && (
        <ul className="liker-list thin-scroll" tabIndex={0} aria-label="People who liked it">
          {people.map((person) => <li key={person.id}><UserProfileLink userId={person.id} name={person.name} imageUrl={person.profileImageUrl} size={36} className="liker-line" /></li>)}
        </ul>
      )}
      {busy && <span role="status"><LoaderCircle size={20} className="spin" aria-label="Loading" /></span>}
      {!busy && (more || error) && (
        <button type="button" className="button" onClick={() => void load(people.length)}><ChevronDown size={16} aria-hidden="true" /><Bi label={error ? { py: "Zài shì yí cì", en: "Try again" } : { py: "Kàn gèng duō", en: "Show more" }} reportable={false} /></button>
      )}
    </Dialog>
  );
}
