"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useHoldRefresh } from "@/lib/live";
import { getPlayer, leavePlayer, mayPlay, playSound, soundTurn, stopFollowing, stopSound, usePlayer } from "@/lib/player";
import { soundProblemAction } from "@/app/actions/sounds";
import { PART_GAP } from "@/lib/voice-parts";
import { clipHere, ClipProblem, forgetClip, loadQuietly, localClip, soundAddress } from "@/lib/wave";

// `turnId` (optional): the server also saves the normal-speed clip to that saved conversation turn.
// `follow` (optional): the name of the words on the page that this part reads. They get the moving grey box (components/FollowWords.tsx).
export type Part = { text: string; lang: "zh" | "en"; speechText?: string; turnId?: string; follow?: string };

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

// v=2: phones may still keep broken sounds of the first address for an hour. A new address leaves them behind.
export const clipAddress = (text: string, lang: "zh" | "en" = "zh") => `/api/voice/clip?v=2&lang=${lang}&text=${encodeURIComponent(text.trim())}`;
const MAKE: RequestInit = { headers: { "X-Make": "1" } };

// Answers of Mei in a chat. They are asked with POST, because the server also saves the clip to the chat.
const turnClips = new Map<string, Promise<string>>();

const turnKey = (part: Part) => `${part.turnId}|${part.lang}|${speakText(part)}`;

function loadTurnClip(part: Part): Promise<string> {
  const key = turnKey(part);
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
    return soundAddress(res);
  })();
  turnClips.set(key, clip);
  clip.catch(() => turnClips.delete(key));
  return clip;
}

// Gets one clip: from this phone, or from the server. A clip that was never made is made now, one time.
// When it does not come, it tries once more. Not when the server already said why, for example that the daily limit is reached.
async function loadClip(part: Part): Promise<string> {
  const src = clipAddress(speakText(part), part.lang);
  const load = (init: RequestInit) => (part.turnId ? loadTurnClip(part) : localClip(src, init));
  try {
    return await load(MAKE);
  } catch (error) {
    // 204: the quiet loading was still busy and only found out that the clip does not exist yet. Now it is made.
    if (error instanceof ClipProblem && ![0, 204, 502, 504].includes(error.status)) throw error;
    return load({ ...MAKE, cache: "reload" });
  }
}

// The file is here but the phone cannot play it: forget it and get it one more time.
function loadAgain(part: Part): Promise<string> {
  if (part.turnId) turnClips.delete(turnKey(part));
  else forgetClip(clipAddress(speakText(part), part.lang));
  return loadClip(part);
}

// Loads sounds before the tap. Without "make" only saved clips are loaded, so it never costs a voice call.
export function prepareVoice(parts: Part[], make = false) {
  parts.forEach((part) => { if (!part.turnId) loadQuietly(clipAddress(speakText(part), part.lang), make ? MAKE : undefined); });
}

export function warmUpCommonClips() {
  prepareVoice(COMMON_PARTS);
}

/** The sound of one part as a local address. It is made when it was never made. It throws when that does not work. */
export const voiceAddress = (part: Part): Promise<string> => loadClip(part);

// Tells when the voice of one part is here, or could not be made. It never asks twice for the same clip.
export const voiceArrived = (part: Part): Promise<boolean> => loadClip(part).then(() => true, () => false);

// The phone's own Mandarin voice. Cantonese ("zh-HK") says the same words in a completely different way, so it is never used.
function mandarinVoice() {
  const voices = window.speechSynthesis.getVoices();
  const code = (voice: SpeechSynthesisVoice) => voice.lang.toLowerCase().replace("_", "-");
  return voices.find((voice) => /^(zh-cn|cmn-cn|cmn-hans|zh-hans)/.test(code(voice))) ?? voices.find((voice) => /^(zh-tw|cmn)/.test(code(voice)));
}

// What the person reads. The server's own words when it said why, and otherwise one short line.
const reason = (error: unknown) => (error instanceof ClipProblem && error.status >= 400 ? error.message : "The sound could not load. Tap to try again.");

// Writes the real error into the Activity log of the admin. The answer says if the phone's own voice may speak instead.
// It is off at the start, because the phone can say a tone wrongly.
async function tellProblem(part: Part, error: unknown): Promise<boolean> {
  const status = error instanceof ClipProblem ? error.status : 0;
  const name = error instanceof Error ? error.name : "unknown";
  // The file came and starts like a sound, but the phone refused it: then its size is written down too.
  const local = error instanceof DOMException && !part.turnId ? clipHere(clipAddress(speakText(part), part.lang)) : null;
  const size = local ? await fetch(local).then((answer) => answer.blob()).then((blob) => blob.size, () => 0) : 0;
  const file = error instanceof ClipProblem ? error.file : size ? `${size} bytes, starts with RIFF` : "";
  return soundProblemAction({ text: speakText(part), lang: part.lang, inChat: Boolean(part.turnId), status, name: status ? "Server answer" : name, file }).catch(() => false);
}

// Plays Mei's saved voice. When it cannot load, it says so. The wrong voice never plays by itself.
export function useMeiVoice() {
  const [me] = useState<object>(() => ({}));
  const player = usePlayer();
  const [speaking, setSpeaking] = useState(false);
  useHoldRefresh(speaking);
  // True from the tap until the first sound. The button shows a small spinner in that time.
  const [loading, setLoading] = useState(false);
  const [fallbackUsed, setFallbackUsed] = useState(false);
  const [error, setError] = useState("");
  const run = useRef(0);
  const last = useRef<{ parts: Part[]; slow: boolean } | null>(null);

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

  // Asks for every part at once, then plays them in order with a short pause between. The answer is false when a sound did not work,
  // or when something else stopped it, for example another sound. Then no later part starts.
  const play = useCallback(
    async (parts: Part[], slow = false): Promise<boolean> => {
      const id = ++run.current;
      let worked = true;
      last.current = { parts, slow };
      stopSound();
      let turn = soundTurn();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      setError("");
      setFallbackUsed(false);
      setSpeaking(true);
      const ready = parts[0] && !parts[0].turnId && clipHere(clipAddress(speakText(parts[0]), parts[0].lang));
      setLoading(!ready);
      const clips = parts.map((part) => loadClip(part));
      clips.forEach((clip) => clip.catch(() => undefined));
      for (let i = 0; i < parts.length; i++) {
        try {
          // A clip that is already here starts inside the tap itself.
          const url = i === 0 && ready ? ready : await clips[i];
          if (id !== run.current) return true;
          if (!mayPlay(turn)) { worked = false; break; }
          setLoading(false);
          const how = { rate: slow ? 0.7 : 1, follow: parts[i].follow };
          const begin = (address: string) => {
            const sound = playSound(me, address, how);
            turn = soundTurn();
            return sound;
          };
          const end = await begin(url).catch(async (problem: unknown) => {
            if (!(problem instanceof DOMException) || problem.name === "NotAllowedError") throw problem;
            const fresh = await loadAgain(parts[i]);
            return id === run.current && mayPlay(turn) ? begin(fresh) : "stopped";
          });
          if (id !== run.current) return true;
          // Another sound or a video took over.
          if (end === "stopped") { worked = false; break; }
        } catch (e) {
          if (id !== run.current) return true;
          worked = false;
          setLoading(false);
          setError(reason(e));
          // A sound the admin marked as wrong stays silent until it is made again.
          if (e instanceof ClipProblem && e.status === 410) continue;
          const phoneMaySpeak = await tellProblem(parts[i], e);
          if (id !== run.current) return true;
          if (!phoneMaySpeak || !mayPlay(turn)) break;
          setFallbackUsed(true);
          await browserVoice(parts[i], slow);
          if (id !== run.current) return true;
          worked = true;
        }
        if (i < parts.length - 1) await new Promise((r) => setTimeout(r, PART_GAP));
      }
      if (id === run.current) {
        setSpeaking(false);
        setLoading(false);
      }
      return worked;
    },
    [browserVoice, me]
  );

  // The Try again button: the same words one more time.
  const again = useCallback(() => { if (last.current) void play(last.current.parts, last.current.slow); }, [play]);

  // Stops the voice at once. The run number tells the loop above to end.
  const stop = useCallback(() => {
    run.current += 1;
    stopSound(me);
    stopFollowing(me);
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
    setLoading(false);
  }, [me]);

  return { play, stop, again, now, speaking, loading, fallbackUsed, error };
}
