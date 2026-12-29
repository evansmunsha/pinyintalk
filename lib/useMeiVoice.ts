"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getPlayer, leavePlayer, playSound, stopSound, usePlayer } from "@/lib/player";
import { clipHere, ClipProblem, loadQuietly, localClip } from "@/lib/wave";

// `turnId` (optional): the server also saves the normal-speed clip to that saved conversation turn.
export type Part = { text: string; lang: "zh" | "en"; speechText?: string; turnId?: string };

function speakText(part: Part) {
  return part.lang === "zh" ? part.speechText || part.text : part.text;
}

// Common Mei lines, requested in the background so the first answer can play straight away.
export const COMMON_PARTS: Part[] = [
  { text: "nǐ hǎo", lang: "zh", speechText: "你好" },
  { text: "wǒ hěn hǎo, xièxie", lang: "zh", speechText: "我很好，谢谢" },
  { text: "wǒ jiào Mei", lang: "zh", speechText: "我叫Mei" },
  { text: "I said, hello.", lang: "en" },
  { text: "I said, I am very well, thank you.", lang: "en" },
  { text: "I said, my name is Mei.", lang: "en" },
];

export const clipAddress = (text: string, lang: "zh" | "en" = "zh") => `/api/voice/clip?lang=${lang}&text=${encodeURIComponent(text.trim())}`;
const MAKE: RequestInit = { headers: { "X-Make": "1" } };

// Answers of Mei in a chat. They are asked with POST, because the server also saves the clip to the chat.
const turnClips = new Map<string, Promise<string>>();

function loadTurnClip(part: Part): Promise<string> {
  const key = `${part.turnId}|${part.lang}|${speakText(part)}`;
  const known = turnClips.get(key);
  if (known) return known;
  const clip = (async () => {
    const res = await fetch("/api/voice/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: speakText(part), lang: part.lang, turnId: part.turnId }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new ClipProblem([body.error ?? "Voice failed", body.detail].filter(Boolean).join(" — "), res.status);
    }
    return URL.createObjectURL(await res.blob());
  })();
  turnClips.set(key, clip);
  clip.catch(() => turnClips.delete(key));
  return clip;
}

// Gets one clip: from this phone, or from the server. A clip that was never made is made now.
async function loadClip(part: Part): Promise<string> {
  if (part.turnId) return loadTurnClip(part);
  const src = clipAddress(speakText(part), part.lang);
  try {
    return await localClip(src, MAKE);
  } catch (error) {
    // The quiet loading was still busy and only found out that the clip does not exist yet. Ask again and make it.
    if (error instanceof ClipProblem && error.status === 204) return localClip(src, MAKE);
    throw error;
  }
}

// Loads sounds before the tap. Without "make" only saved clips are loaded, so it never costs a voice call.
export function prepareVoice(parts: Part[], make = false) {
  parts.forEach((part) => { if (!part.turnId) loadQuietly(clipAddress(speakText(part), part.lang), make ? MAKE : undefined); });
}

export function warmUpCommonClips() {
  prepareVoice(COMMON_PARTS);
}

// Tells when the voice of one part is here, or could not be made. It never asks twice for the same clip.
export const voiceArrived = (part: Part): Promise<boolean> => loadClip(part).then(() => true, () => false);

// The phone's own Mandarin voice. Cantonese ("zh-HK") says the same words in a completely different way, so it is never used.
function mandarinVoice() {
  const voices = window.speechSynthesis.getVoices();
  const code = (voice: SpeechSynthesisVoice) => voice.lang.toLowerCase().replace("_", "-");
  return voices.find((voice) => /^(zh-cn|cmn-cn|cmn-hans|zh-hans)/.test(code(voice))) ?? voices.find((voice) => /^(zh-tw|cmn)/.test(code(voice)));
}

// Plays Mei's saved voice. The phone's own voice is only used when Mei's voice cannot be loaded.
export function useMeiVoice() {
  const [me] = useState<object>(() => ({}));
  const player = usePlayer();
  const [speaking, setSpeaking] = useState(false);
  // True from the tap until the first sound. The button shows a small spinner in that time.
  const [loading, setLoading] = useState(false);
  const [fallbackUsed, setFallbackUsed] = useState(false);
  const [error, setError] = useState("");
  const run = useRef(0);

  // The clip that plays now. The wave (components/VoiceWave.tsx) reads it. Null while the phone's own voice speaks.
  const now = player.who === me && player.url ? { audio: getPlayer(), url: player.url } : null;

  useEffect(() => () => { run.current += 1; leavePlayer(me); }, [me]);

  const browserVoice = useCallback(
    (part: Part, slow: boolean) =>
      new Promise<void>((resolve) => {
        if (!("speechSynthesis" in window)) return resolve();
        const u = new SpeechSynthesisUtterance(speakText(part));
        u.lang = part.lang === "zh" ? "zh-CN" : "en-US";
        u.rate = slow ? 0.6 : 0.9;
        const voice = part.lang === "zh" ? mandarinVoice() : undefined;
        if (voice) u.voice = voice;
        u.onend = () => resolve();
        u.onerror = () => resolve();
        window.speechSynthesis.speak(u);
      }),
    []
  );

  // Asks for every part at once, then plays them in order with a short pause between.
  const play = useCallback(
    async (parts: Part[], slow = false) => {
      const id = ++run.current;
      stopSound();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      setError("");
      setSpeaking(true);
      const ready = parts[0] && !parts[0].turnId && clipHere(clipAddress(speakText(parts[0]), parts[0].lang));
      setLoading(!ready);
      const clips = parts.map((part) => loadClip(part));
      clips.forEach((clip) => clip.catch(() => undefined));
      for (let i = 0; i < parts.length; i++) {
        try {
          // A clip that is already here starts inside the tap itself.
          const url = i === 0 && ready ? ready : await clips[i];
          if (id !== run.current) return;
          setLoading(false);
          const how = await playSound(me, url, { rate: slow ? 0.7 : 1 });
          if (id !== run.current) return;
          // Another sound or a video took over.
          if (how === "stopped") break;
        } catch (e) {
          if (id !== run.current) return;
          setLoading(false);
          setError(e instanceof Error ? e.message : "Voice failed");
          // A sound the admin marked as wrong stays silent until it is made again.
          if (e instanceof ClipProblem && e.status === 410) continue;
          setFallbackUsed(true);
          await browserVoice(parts[i], slow);
          if (id !== run.current) return;
        }
        if (i < parts.length - 1) await new Promise((r) => setTimeout(r, 300));
      }
      if (id === run.current) setSpeaking(false);
    },
    [browserVoice, me]
  );

  // Stops the voice at once. The run number tells the loop above to end.
  const stop = useCallback(() => {
    run.current += 1;
    stopSound(me);
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
    setLoading(false);
  }, [me]);

  return { play, stop, now, speaking, loading, fallbackUsed, error };
}
