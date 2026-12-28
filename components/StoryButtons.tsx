"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Bookmark, BookmarkCheck, Sparkles } from "lucide-react";
import { makeStoryAction, saveStoryAction } from "@/app/actions/story";
import { Bi, ErrorBox } from "@/components/Bi";
import { orNetworkError } from "@/lib/safe-action";
import { T } from "@/lib/ui-text";

// The button that makes a new story.
export function NewStoryButton({ first }: { first: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <>
      <button type="button" className="button" disabled={pending} onClick={() => { setError(""); start(async () => { const result = await orNetworkError(makeStoryAction()); if (result.ok) router.push("/learn/story"); else setError(result.error); }); }}>
        <Sparkles size={16} aria-hidden="true" />
        <Bi label={pending ? { py: "Mei zhèngzài xiě…", en: "Mei is making your story…" } : first ? { py: "Xiě wǒ de gùshi", en: "Make my story" } : { py: "Xīn gùshi", en: "New story" }} reportable={false} />
      </button>
      <ErrorBox message={error} />
    </>
  );
}

// Keeps a story, or takes it out of the saved list.
export function SaveStoryButton({ storyId, saved }: { storyId: string; saved: boolean }) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <>
      <button type="button" className="button" aria-pressed={saved} disabled={pending} onClick={() => { setError(""); start(async () => { const result = await orNetworkError(saveStoryAction(storyId, !saved)); if (!result.ok) setError(result.error); }); }}>
        {saved ? <BookmarkCheck size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}
        <Bi label={saved ? { py: "Yǐ bǎocún", en: "Saved" } : T.save} reportable={false} />
      </button>
      <ErrorBox message={error} />
    </>
  );
}
