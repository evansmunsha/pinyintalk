"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useHoldRefresh } from "@/lib/live";
import { blobToWav } from "@/lib/toWav";

export const MAX_RECORD_SECONDS = 15;
export type RecorderState = "ready" | "recording" | "blocked" | "error";

// MediaRecorder that stops by itself after maxSeconds. Returns a WAV blob from stop().
export function useRecorder(maxSeconds = MAX_RECORD_SECONDS) {
  const [state, setState] = useState<RecorderState>("ready");
  const [seconds, setSeconds] = useState(0);
  useHoldRefresh(state === "recording");
  // The open microphone while recording. The live wave (components/LiveWave.tsx) reads the loudness from it.
  const [stream, setStream] = useState<MediaStream | null>(null);
  const microphone = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const resolveStop = useRef<((b: Blob | null) => void) | null>(null);

  const clear = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };

  // Leaving the page stops the timer and lets the microphone go.
  const left = useRef(false);
  useEffect(() => {
    left.current = false;
    return () => {
      left.current = true;
      clear();
      microphone.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const stop = useCallback((): Promise<Blob | null> => {
    return new Promise((resolve) => {
      if (!recorder.current || recorder.current.state === "inactive") return resolve(null);
      resolveStop.current = resolve;
      recorder.current.stop();
    });
  }, []);

  const start = useCallback(async (onAutoStop: (blob: Blob | null) => void) => {
    try {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      // The person left the page while the phone was still asking for permission.
      if (left.current) return mic.getTracks().forEach((track) => track.stop());
      microphone.current = mic;
      chunks.current = [];
      const rec = new MediaRecorder(mic);
      recorder.current = rec;
      rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      rec.onstop = async () => {
        clear();
        mic.getTracks().forEach((t) => t.stop());
        microphone.current = null;
        setStream(null);
        setState("ready");
        // Nobody is here any more to hear or send it.
        if (left.current) return;
        let wav: Blob | null = null;
        try {
          wav = chunks.current.length ? await blobToWav(new Blob(chunks.current, { type: rec.mimeType })) : null;
        } catch {
          wav = null;
        }
        if (resolveStop.current) {
          resolveStop.current(wav);
          resolveStop.current = null;
        } else onAutoStop(wav);
      };
      rec.start();
      setSeconds(0);
      setStream(mic);
      setState("recording");
      timer.current = setInterval(() => {
        setSeconds((s) => {
          if (s + 1 >= maxSeconds && rec.state === "recording") rec.stop();
          return s + 1;
        });
      }, 1000);
    } catch (e) {
      microphone.current?.getTracks().forEach((track) => track.stop());
      setState(e instanceof DOMException && e.name === "NotAllowedError" ? "blocked" : "error");
    }
  }, [maxSeconds]);

  return { state, seconds, stream, start, stop };
}
