"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Circle, Play, Square, Trash2, Undo2, Upload } from "lucide-react";
import { upload } from "@vercel/blob/client";
import { Bi, ErrorBox } from "@/components/Bi";
import { useHoldRefresh } from "@/lib/live";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Help } from "@/components/Help";
import { HELP, T, type Label } from "@/lib/ui-text";

const EXTENSIONS: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };

// Shows seconds as a clock, for example 0:45.
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

// Reads how long a video is. Some recorded files do not say it until the player jumps to the end.
function videoSeconds(file: Blob): Promise<number> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    const finish = (seconds: number) => { URL.revokeObjectURL(url); resolve(seconds); };
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      if (Number.isFinite(video.duration)) return finish(video.duration);
      video.ondurationchange = () => { if (Number.isFinite(video.duration)) finish(video.duration); };
      video.currentTime = 1e7;
    };
    video.onerror = () => { URL.revokeObjectURL(url); reject(new Error("unreadable")); };
    video.src = url;
  });
}

// Records or chooses one video. The person watches it first. Only after a tap on "Use this video" it goes
// straight to the private store, so trying again does not use up the daily limit or the internet.
// The application video and the teaching videos both use it, each with its own store.
export function VideoInput({ title, folder, uploadUrl, maxSeconds, maxMegabytes, limitHelp, value, watchUrl, onChange, onBusy, liveLabel, children }: {
  title: Label;
  /** The person's own folder in the store, for example "teacher-videos/<id>/". */
  folder: string;
  uploadUrl: string;
  maxSeconds: number;
  maxMegabytes: number;
  limitHelp: Label;
  /** The place of a video that is already uploaded. */
  value: string | null;
  /** Plays the uploaded video again after coming back to the page. */
  watchUrl?: string;
  onChange: (path: string | null, info?: { seconds: number; bytes: number; /** The file itself, for example to make a picture from it. */ video: Blob }) => void;
  onBusy: (busy: boolean) => void;
  /** Words shown while recording. */
  liveLabel?: (seconds: number) => Label;
  /** Tips above the buttons. */
  children?: ReactNode;
}) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [percent, setPercent] = useState<number | null>(null);
  useHoldRefresh(recording || percent !== null);
  // "used" means: this one is uploaded already.
  const [preview, setPreview] = useState<{ video: Blob; url: string; seconds: number; used: boolean } | null>(null);
  const [watching, setWatching] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const live = useRef<HTMLVideoElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const maxBytes = maxMegabytes * 1024 * 1024;

  // Turns the camera off when the person leaves the page.
  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
    recorder.current?.stream.getTracks().forEach((track) => track.stop());
  }, []);
  // Frees the memory of an old preview.
  const previewUrl = preview?.url;
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  // Checks a new video and shows it, so the person can watch it before sending. The uploaded one stays until then.
  async function show(video: Blob) {
    setError("");
    if (!EXTENSIONS[video.type.split(";")[0]]) return setError("Please choose an MP4, WebM or MOV video.");
    if (video.size > maxBytes) return setError(`This video is too big. The limit is ${maxMegabytes} MB.`);
    try {
      const length = await videoSeconds(video);
      if (length > maxSeconds + 2) return setError("This video is too long. The limit is 2 minutes.");
      setWatching(false);
      setPreview({ video, url: URL.createObjectURL(video), seconds: Math.max(1, Math.round(length)), used: false });
    } catch {
      setError("This video cannot be opened. Please choose an MP4, WebM or MOV video.");
    }
  }

  // Sends the watched video to the private store.
  async function send() {
    if (!preview) return;
    setError("");
    const type = preview.video.type.split(";")[0];
    setPercent(0);
    onBusy(true);
    try {
      const result = await upload(`${folder}${crypto.randomUUID()}.${EXTENSIONS[type]}`, new Blob([preview.video], { type }), {
        access: "private",
        handleUploadUrl: uploadUrl,
        contentType: type,
        multipart: preview.video.size > 20 * 1024 * 1024,
        onUploadProgress: ({ percentage }) => setPercent(Math.round(percentage)),
      });
      setPreview({ ...preview, used: true });
      onChange(result.pathname, { seconds: preview.seconds, bytes: preview.video.size, video: preview.video });
    } catch {
      setError("The video could not be sent. Check your internet, or try again tomorrow if you sent many today.");
    } finally {
      setPercent(null);
      onBusy(false);
    }
  }

  // Opens the camera and records. It stops by itself at the end of the time.
  async function startRecording() {
    setError("");
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } } });
      const camera = stream;
      const mimeType = ["video/mp4", "video/webm"].find((type) => MediaRecorder.isTypeSupported(type));
      const next = new MediaRecorder(camera, { mimeType, videoBitsPerSecond: 2_000_000 });
      const chunks: Blob[] = [];
      next.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      next.onstop = () => {
        if (timer.current) clearInterval(timer.current);
        camera.getTracks().forEach((track) => track.stop());
        setRecording(false);
        if (chunks.length) void show(new Blob(chunks, { type: next.mimeType }));
      };
      recorder.current = next;
      next.start(1000);
      const started = Date.now();
      setSeconds(0);
      setPreview(null);
      setWatching(false);
      setRecording(true);
      timer.current = setInterval(() => {
        const passed = Math.floor((Date.now() - started) / 1000);
        setSeconds(Math.min(passed, maxSeconds));
        if (passed >= maxSeconds && next.state === "recording") next.stop();
      }, 500);
      requestAnimationFrame(() => { if (live.current) live.current.srcObject = camera; });
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      setError("The camera could not be opened. Allow the camera and microphone in your browser, or choose a video file.");
    }
  }

  const busy = percent !== null;
  const fresh = preview !== null && !preview.used;
  return (
    <div className="form-field">
      <Bi label={title} reportable={false} />
      {children}
      {recording && (
        <>
          <video ref={live} className="form-video" autoPlay muted playsInline />
          {liveLabel && <Bi label={liveLabel(seconds)} reportable={false} />}
          <p className="form-timer">{clock(seconds)} / {clock(maxSeconds)}</p>
          <button type="button" className="button danger" onClick={() => recorder.current?.stop()}>
            <Square size={16} aria-hidden="true" />
            <Bi label={{ py: "Tíngzhǐ", en: "Stop" }} reportable={false} />
          </button>
        </>
      )}
      {!recording && preview && (fresh || watching) && <video className="form-video" src={preview.url} controls playsInline />}
      {!recording && !preview && value && watching && watchUrl && <video className="form-video" src={watchUrl} controls autoPlay playsInline controlsList="nodownload" onError={() => { setWatching(false); setError("The video could not be played. Please try again."); }} />}
      {busy && <div role="status"><Bi label={{ py: `Zhèngzài fāsòng shìpín, ${percent}%`, en: `Sending your video, ${percent}%` }} reportable={false} /></div>}
      {!recording && !busy && (
        <>
          <div role="status">
            {fresh ? <Help label={HELP.videoWatchFirst} /> : value ? <Bi label={{ py: "Shìpín yǐjīng shàngchuán", en: "Your video is uploaded" }} reportable={false} /> : null}
          </div>
          <div className="form-actions">
            {fresh && <button type="button" className="button primary" onClick={() => void send()}><Check size={16} aria-hidden="true" /><Bi label={{ py: "Yòng zhège shìpín", en: "Use this video" }} reportable={false} /></button>}
            {fresh && value && <button type="button" className="button" onClick={() => setPreview(null)}><Undo2 size={16} aria-hidden="true" /><Bi label={{ py: "Liúxià jiù de shìpín", en: "Keep the old video" }} reportable={false} /></button>}
            {!fresh && value && (watchUrl || preview) && !watching && <button type="button" className="button" onClick={() => { setError(""); setWatching(true); }}><Play size={16} aria-hidden="true" /><Bi label={{ py: "Kàn shìpín", en: "Watch" }} reportable={false} /></button>}
            <button type="button" className={`button${preview || value ? "" : " primary"}`} onClick={startRecording}><Circle size={16} aria-hidden="true" /><Bi label={preview || value ? { py: "Chóngxīn lùzhì", en: "Record again" } : { py: "Lùzhì shìpín", en: "Record a video" }} reportable={false} /></button>
            <button type="button" className="button" onClick={() => file.current?.click()}><Upload size={16} aria-hidden="true" /><Bi label={{ py: "Xuǎn shìpín", en: "Choose a video file" }} reportable={false} /></button>
            {!fresh && value && <button type="button" className="button danger" onClick={() => setRemoving(true)}><Trash2 size={16} aria-hidden="true" /><Bi label={{ py: "Shāndiào", en: "Remove" }} reportable={false} /></button>}
          </div>
        </>
      )}
      <input ref={file} type="file" hidden accept="video/mp4,video/webm,video/quicktime" aria-label="Choose a video file" onChange={(event) => { const chosen = event.target.files?.[0]; event.target.value = ""; if (chosen) void show(chosen); }} />
      <Help label={limitHelp} />
      <ErrorBox message={error} />
      {removing && (
        <ConfirmDialog title={{ py: "Shāndiào shìpín", en: "Remove the video" }} message={{ py: "Yào shāndiào zhège shìpín ma?", en: "Remove this video? You will need to send a new one." }} confirmLabel={T.delete} danger onCancel={() => setRemoving(false)} onConfirm={() => { setRemoving(false); setPreview(null); setWatching(false); onChange(null); }} />
      )}
    </div>
  );
}
